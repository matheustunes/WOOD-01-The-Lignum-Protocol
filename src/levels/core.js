// All raised routes are optional; the ground route keeps every encounter reachable.
export const CORE=Object.freeze({
  width:18600,height:720,bossTrigger:19000,bossX:18000,
  sections:[0,2300,4600,6900,9200,11500,13800,16100,18600],
  platforms:[{x:720,y:520,w:210},{x:1350,y:460,w:210},{x:2070,y:520,w:190},{x:2900,y:485,w:220},{x:3640,y:445,w:210},{x:4380,y:510,w:210},{x:5200,y:470,w:200},{x:6000,y:520,w:220},{x:6800,y:450,w:220},{x:7600,y:510,w:210},{x:8400,y:465,w:210},{x:9250,y:520,w:200},{x:10050,y:450,w:220},{x:10900,y:510,w:200},{x:11700,y:470,w:210},{x:12500,y:520,w:210},{x:13350,y:450,w:220},{x:14200,y:510,w:210},{x:15000,y:470,w:210},{x:15800,y:520,w:200},{x:16700,y:465,w:210},{x:17500,y:510,w:190}],
  covers:[{x:2500,w:60,h:48},{x:4700,w:60,h:48},{x:7100,w:60,h:48},{x:9600,w:60,h:48},{x:12000,w:60,h:48},{x:14600,w:60,h:48},{x:16900,w:60,h:48}],
  logs:[{x:3690,y:445,hp:60},{x:10100,y:450,hp:60},{x:15100,y:470,hp:60}],
  saws:[],chests:[{x:1050,reward:'heal'},{x:3900,reward:'shield'},{x:6200,reward:'rapid'},{x:9500,reward:'heal'},{x:12700,reward:'shield'},{x:16300,reward:'heal'}],
  waves:[
    {at:450,types:['core_corrupt','core_watcher'],max:2,interval:1100},
    {at:2800,types:['core_sentinel','core_corrupt','core_watcher'],max:3,interval:1100},
    {at:5100,types:['core_watcher','core_executor','core_corrupt'],max:3,interval:1100},
    {at:7400,types:['core_sentinel','core_watcher','core_corrupt'],max:3,interval:1100},
    {at:9700,types:['core_executor','core_corrupt','core_watcher'],max:3,interval:1100},
    {at:12000,types:['core_sentinel','core_executor','core_watcher'],max:3,interval:1100},
    {at:14300,types:['core_corrupt','core_sentinel','core_watcher','core_executor'],max:3,interval:1100},
    {at:16400,types:['core_watcher','core_corrupt','core_sentinel'],max:3,interval:1100}
  ],
  checkpoints:[{x:2600,waves:1},{x:7200,waves:3},{x:11800,waves:5},{x:16200,waves:7},{x:17400,waves:8}]
});
