import Phaser from 'phaser';
export default class MovingPlatform extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, data) {
    super(scene,data.x,data.y,'forest-wood');scene.add.existing(this);scene.physics.add.existing(this);
    this.setDisplaySize(120,24).setImmovable(true).setDepth(1);this.body.setSize(96,32);this.body.setAllowGravity(false);
    this.body.setFriction(1,0);this.axis=data.axis;this.start=data[this.axis];this.end=this.start+data.distance;this.speed=data.speed;this.direction=Math.sign(data.distance);
    this.play('platform-operate');
  }
  update() {
    const position=this.body.center[this.axis];
    if(position>=Math.max(this.start,this.end))this.direction=-1;
    else if(position<=Math.min(this.start,this.end))this.direction=1;
    this.setVelocity(this.axis==='x'?this.direction*this.speed:0,this.axis==='y'?this.direction*this.speed:0);
  }
}
