#!/usr/bin/env python3
"""Offline local QtWebEngine launcher; Qt and PyQt are supplied in runtime/."""
import http.server
import json
import os
import socket
import signal
import sys
import threading
from PyQt5.QtCore import QCoreApplication, QTimer, Qt, QUrl
from PyQt5.QtWidgets import QApplication
from PyQt5.QtWebEngineWidgets import QWebEnginePage, QWebEngineProfile, QWebEngineScript, QWebEngineView

ROOT = os.path.dirname(os.path.abspath(__file__))
if os.name == 'posix' and os.environ.get('WOOD01_DIAGNOSTIC_GROUP') != '1' and os.getpgrp() != os.getpid():
    os.setsid()  # Isolate only this browser and its subprocesses for cleanup.
os.chdir(ROOT)
mode = sys.argv[1] if len(sys.argv) > 1 else 'diagnostic'
if mode not in ('game', 'diagnostic', 'htmlcheck'):
    raise SystemExit('Unknown launch mode')
if mode == 'game':
    os.environ['QTWEBENGINE_CHROMIUM_FLAGS'] = (os.environ.get('QTWEBENGINE_CHROMIUM_FLAGS', '') + ' --autoplay-policy=no-user-gesture-required').strip()

class LocalServer(http.server.HTTPServer):
    allow_reuse_address = True

try:
    server = LocalServer(('127.0.0.1', 39017), http.server.SimpleHTTPRequestHandler)
except OSError as exc:
    raise SystemExit('Port 39017 unavailable; refusing to change save origin: ' + str(exc))
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
QCoreApplication.setAttribute(Qt.AA_ShareOpenGLContexts, True)
app = QApplication(sys.argv[:1])
signal.signal(signal.SIGTERM, lambda signum, frame: app.quit())
signal.signal(signal.SIGINT, lambda signum, frame: app.quit())
heartbeat = QTimer()
heartbeat.timeout.connect(lambda: None)
heartbeat.start(250)
profile = QWebEngineProfile('wood01', app)
profile.setPersistentStoragePath(os.path.join(ROOT, 'saves', 'storage'))
profile.setCachePath(os.path.join(ROOT, 'saves', 'cache'))
profile.setHttpCacheType(QWebEngineProfile.NoCache)
profile.setPersistentCookiesPolicy(QWebEngineProfile.ForcePersistentCookies)
class LoggedPage(QWebEnginePage):
    def javaScriptConsoleMessage(self, level, message, line, source):
        print('JS console:', level, source, line, message, flush=True)

view = QWebEngineView()
page = LoggedPage(profile, view)
view.setPage(page)
page.windowCloseRequested.connect(app.quit)
def renderer_terminated(status, exit_code):
    print('ERRO: processo de renderizacao terminou; status:', int(status), 'exit:', exit_code, flush=True)
    app.exit(43)
if hasattr(page, 'renderProcessTerminated'):
    page.renderProcessTerminated.connect(renderer_terminated)
mapping = QWebEngineScript()
mapping.setName('wood01-r36s-gamepad')
mapping.setInjectionPoint(QWebEngineScript.DocumentCreation)
mapping.setWorldId(QWebEngineScript.MainWorld)
mapping.setSourceCode("""(function(){
  if(!navigator.getGamepads)return;
  var original=navigator.getGamepads.bind(navigator);
  var rawIndex=[0,1,3,2,4,5,6,7,12,13,14,15,8,9,10,11,16];
  navigator.getGamepads=function(){
    var pads=original(),out=[];
    for(var i=0;i<pads.length;i++){
      var pad=pads[i];
      if(!pad||pad.mapping!==''){out.push(pad);continue;}
      out.push(new Proxy(pad,{get:function(target,key){
        if(key==='mapping')return 'standard';
        if(key==='buttons')return rawIndex.map(function(n){return target.buttons[n]||{pressed:false,touched:false,value:0};});
        var value=target[key];return typeof value==='function'?value.bind(target):value;
      }}));
    }
    return out;
  };
})();""")
page.scripts().insert(mapping)
script = QWebEngineScript()
script.setName('wood01-exit-shortcut')
script.setInjectionPoint(QWebEngineScript.DocumentReady)
script.setWorldId(QWebEngineScript.MainWorld)
script.setSourceCode("""(function(){var start=0;setInterval(function(){
  var pads=navigator.getGamepads?navigator.getGamepads():[];
  for(var i=0;i<pads.length;i++){var p=pads[i];if(p&&p.buttons[8]&&p.buttons[9]&&p.buttons[8].pressed&&p.buttons[9].pressed){
    if(!start)start=Date.now();if(Date.now()-start>1200)window.close();return;
  }}start=0;},100);})();""")
page.scripts().insert(script)
view.resize(640, 480)
view.showFullScreen()
page.loadFinished.connect(lambda ok: print('page loaded:', ok, flush=True))
startup = {'menu': False}
def check_progress():
    try:
        with open('/proc/meminfo', encoding='utf8') as mem:
            print('Memory:', ' '.join(line.strip() for line in mem if line.startswith(('MemAvailable:', 'MemFree:', 'SwapFree:'))), flush=True)
    except OSError:
        pass
    def checked(result):
        if not result:
            print('Startup: estado indisponivel; navegador ainda pode estar carregando.', flush=True)
            return
        try:
            state = json.loads(result)
            print('Startup:', state, flush=True)
            if state.get('menu'):
                startup['menu'] = True
        except (TypeError, ValueError) as exc:
            print('Startup: resposta inesperada:', repr(result), repr(exc), flush=True)
    page.runJavaScript("""(function(){try{var g=window.__woodGame,c=document.querySelector('canvas'),p=g&&g.scene&&g.scene.getScene('PreloadScene');return JSON.stringify({fps:g&&g.loop?g.loop.actualFps:null,renderer:(function(){try{var gl=g&&g.renderer&&g.renderer.gl;if(!gl)return null;var ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);}catch(e){return String(e);}})(),scenes:g&&g.scene?g.scene.scenes.map(function(s){return {key:s.sys.settings.key,status:s.sys.settings.status,active:s.sys.isActive()};}):[],ready:document.readyState,canvas:!!c,width:c?c.width:0,height:c?c.height:0,menu:!!(g&&g.scene&&g.scene.isActive('MenuScene')),progress:p&&p.load?p.load.progress:null,loader:p&&p.load?{state:p.load.state,pending:p.load.list.size,inflight:p.load.inflight.size,inflightFiles:p.load.inflight.entries.map(function(f){return {key:f.key,type:f.type,state:f.state,src:f.src||null};}),processing:p.load.queue.size,files:p.load.queue.entries.map(function(f){return {key:f.key,type:f.type,state:f.state};}),failed:p.load.totalFailed}:null});}catch(e){return JSON.stringify({error:String(e)});}})()""", checked)
if mode == 'htmlcheck':
    # This page deliberately has no Phaser/canvas: exercise QtWebEngine first.
    QTimer.singleShot(12000, app.quit)
else:
    progress_timer = QTimer()
    progress_timer.timeout.connect(check_progress)
    progress_timer.start(10000)
    QTimer.singleShot(180000, lambda: None if startup['menu'] else (print('ERRO: menu nao iniciou em 180 segundos.', flush=True), app.exit(42)))
path = 'game/' if mode == 'game' else ('html-check.html' if mode == 'htmlcheck' else 'diagnostic/')
url = 'http://127.0.0.1:39017/' + path
if mode == 'game':
    url += '?r36s=9'  # Evita reutilizar HTML antigo sem alterar a origem dos salvamentos.
print('Opening', url, flush=True)
view.load(QUrl(url))
try:
    status = app.exec_()
finally:
    server.shutdown()
    server.server_close()
sys.exit(status)

