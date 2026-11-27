param([int]$Port=4200,[switch]$NoBrowser)
$ErrorActionPreference='Stop'
$root=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'jogo'))
if(!(Test-Path -LiteralPath (Join-Path $root 'index.html') -PathType Leaf)){throw 'Pasta jogo ou index.html ausente.'}
$listener=$null
foreach($candidate in $Port..($Port+10)){
  $attempt=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,$candidate)
  try{$attempt.Start();$listener=$attempt;$Port=$candidate;break}catch{$attempt.Stop()}
}
if(!$listener){throw 'Nenhuma porta local disponivel.'}
$url="http://127.0.0.1:$Port/"
Write-Host "WOOD-01: $url"
Write-Host 'Mantenha esta janela aberta. Feche-a ou pressione Ctrl+C para encerrar.'
if(!$NoBrowser){try{Start-Process $url}catch{Write-Warning 'Nao foi possivel abrir o navegador; use o endereco exibido acima.'}}
$types=@{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.json'='application/json';'.png'='image/png';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.svg'='image/svg+xml';'.wav'='audio/wav';'.mp3'='audio/mpeg';'.ogg'='audio/ogg';'.woff'='font/woff';'.woff2'='font/woff2';'.ico'='image/x-icon'}
try{while($true){
  $client=$listener.AcceptTcpClient()
  try{
    $client.ReceiveTimeout=10000;$stream=$client.GetStream();$reader=[System.IO.StreamReader]::new($stream,[System.Text.Encoding]::ASCII,$false,4096,$true)
    $request=$reader.ReadLine();if(!$request){continue};while(($line=$reader.ReadLine()) -ne ''){if($null -eq $line){break}}
    $parts=$request.Split(' ');$method=$parts[0];$raw=($parts[1] -split '\?',2)[0];$path=[Uri]::UnescapeDataString($raw).TrimStart('/').Replace('/',[System.IO.Path]::DirectorySeparatorChar)
    if(!$path){$path='index.html'};$file=[System.IO.Path]::GetFullPath((Join-Path $root $path));$prefix=$root+[System.IO.Path]::DirectorySeparatorChar
    $ok=($method -eq 'GET' -or $method -eq 'HEAD') -and $file.StartsWith($prefix,[System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $file -PathType Leaf)
    if($ok){$bytes=[System.IO.File]::ReadAllBytes($file);$type=$types[[System.IO.Path]::GetExtension($file).ToLowerInvariant()];if(!$type){$type='application/octet-stream'};$status='200 OK'}
    else{$bytes=[System.Text.Encoding]::UTF8.GetBytes('Not found');$type='text/plain; charset=utf-8';$status='404 Not Found'}
    $header=[System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $status`r`nContent-Type: $type`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`nX-Content-Type-Options: nosniff`r`n`r`n");$stream.Write($header,0,$header.Length);if($method -ne 'HEAD'){$stream.Write($bytes,0,$bytes.Length)};$stream.Flush()
  }catch{Write-Warning "Falha ao atender requisicao local: $($_.Exception.Message)"}finally{if($reader){$reader.Dispose();$reader=$null};$client.Close()}
}}finally{$listener.Stop()}
