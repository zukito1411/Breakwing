import { Euler, Quaternion } from 'three'
import { sampleJointTrack, contacts } from './justiceMotion'
import type { MechRig } from './mechHullRig'
import { FINISH, SLASH } from './duel'

// Body pitch, twist, roll, blade elevation & sweep, elbow bend, free arm,
// right & left knee lift, and binder spread. Negative time is the camera cue.
// The same release key drives the last cinematic frame and first dash frame.
const assault=[
  [0,   -.38, -.68,  .31, .26, 1.23, .4,1.21, -.6,1.7, .86],
  // Cross the chest, lift through the return, then roll into a backhand.
  [.09, -.46, -.49,  .21, .51,  .96, .3, .67, -.4,1.4, .71],
  [contacts[0],-.52,.19,-.14,.03,-.09,.12,-.5,.23,.48,.47],
  [.26, -.26,  .78, -.46,-.53,-1.05, .5,-.62, 1.4,-.4, .33],
  [.34, -.06,   .6, -.34,-.91, -.53, .9, -.4, 1.6,-.4, .49],
  [contacts[1],.15,-.12,.28,.09,.23,.22,.63,1.02,-.25,.84],
  [.51,  .22, -.49,  .58, .92,  .81, .4, .86, .21,1.3, .94],
  [.59, -.32, -.33,  .39, .25, 1.43, .8, .49, 1.5,1.4, .18],
  [contacts[2],-.29,.36,-.51,0,-.22,.09,-.87,-.5,1.45,.94],
  [.79, -.31,  .71, -.69,-.27,-1.03, .5,-.71, .13,1.7, .81],
  // Pull the rifle back to the ribs, pierce, vault and cleave down.
  [.89, -.14, -.59, -.23, -.2,  .46,1.7,1.32,1.62, .5, .24],
  [contacts[3],-.64,.49,.05,.02,-.08,.035,-1,-.64,-.38,.11],
  [1.05,-.61,  .46,  .12, .11, -.12, .1,-.87, -.6,-.2, .21],
  [1.18, .28, -.38,  .29,1.42,  .35, .6, .53, 1.3,1.8,   1],
  [contacts[4],-.48,.21,-.08,-.07,.06,.12,-.8,1.25,-.52,.56],
  [1.39,-.63,  .45,  -.3,-1.09,-.46,.22,-.94, 1.7,-.6, .34],
  [FINISH,-.2, .13, -.08,-.65, -.18, .6, .15,  .7, .1, .31],
]
const cuts=[
  [[.065,-.12,-.62,.27,.71,1.04,.58,.83,-.43,1.4,.7],
   [.19,-.46,.17,-.14,.02,-.08,.12,-.55,.18,.65,.41],
   [.29,-.28,.62,-.36,-.66,-.94,.39,-.67,1.25,-.36,.53]],
  [[.075,-.31,.58,-.41,-.95,-.47,.84,-.51,1.53,-.34,.29],
   [.19,.07,-.08,.25,.07,.13,.16,.52,1.08,-.46,.73],
   [.31,.18,-.62,.51,1.02,.85,.5,.84,-.19,1.31,.95]],
  [[.09,-.11,-.63,-.18,-.28,.59,1.66,1.21,1.36,.32,.58],
   [.19,-.62,.51,.11,.01,-.08,.04,-1.03,-.61,-.36,.12],
   [.275,-.53,.39,.17,.07,-.17,.17,-.66,-.42,.61,.22]],
]
const q=new Quaternion(),rot=new Euler(),aim=new Quaternion()
const angle=(x:number,y:number,z:number)=>q.setFromEuler(rot.set(x,y,z,'YXZ'))
function ease(a:number,b:number,x:number){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

export function poseRaiserStrike(rig:MechRig,time:number,move:number,burst:boolean,chase:boolean,side:boolean,climb:number,reduced:boolean){
  const g=rig.raiser!, pose=g.pose
  sampleJointTrack(burst?assault:cuts[move%3],time,pose)
  const [lean,turn,roll,elev,sweep,flex,guard,right,left,flare]=pose
  const weight=burst?ease(-.68,-.33,time)*(1-ease(1.4,FINISH,time)):ease(0,.08,time)*(1-ease(.29,SLASH,time))
  const motion=weight*(reduced?.47:1)
  const flight=burst?ease(-.18,.09,time):1
  const pitch=chase?Math.PI-.45*climb:side?Math.PI/2:2.74
  const spin=burst && !reduced?2*Math.PI*ease(.485,.71,time):0
  rig.frame.quaternion.slerp(angle((chase?1.43:0)+lean,.36*turn,roll),motion)
  rig.chest.quaternion.slerp(angle(.32*lean,.82*turn,-.21*roll),motion)
  rig.head.quaternion.slerp(angle(-.62*lean+.16*flight,-.94*turn,-.31*roll),weight)
  rig.waist.quaternion.slerp(angle(0,-.22*turn,.11*roll),motion)
  // Solve from the cutting plane back to the shoulder. Turning the torso
  // and folding the elbow must not deflect the blade away from contact.
  aim.copy(rig.frame.quaternion).multiply(rig.chest.quaternion).invert()
  if(spin)rig.frame.rotateY(spin)
  aim.multiply(q.setFromEuler(rot.set(Math.PI/2+(pitch-Math.PI/2)*flight+elev,0,sweep,'XYZ')))
  aim.multiply(angle(-flex,0,0))
  for(let i=0;i<2;i++){
    const p=rig.sides[i],lead=p.side>0, lift=lead?right:left
    const {drive,binder}=g.drives[i]
    p.shoulder.quaternion.slerp(angle(.03,-.39,.1+.22*flare),weight)
    drive.quaternion.slerp(angle(0,0,.55+.57*flare),weight)
    binder.quaternion.slerp(angle(-1.47+.88*flare,.17,.08+.43*flare),weight)
    if(lead){
      p.arm.quaternion.slerp(aim,weight)
      p.elbow.quaternion.slerp(angle(flex,0,0),weight)
      p.hand.quaternion.slerp(angle(0,0,0),weight)
    }else{
      p.arm.quaternion.slerp(angle(guard,-.23,.57+.31*Math.abs(roll)),weight)
      p.elbow.quaternion.slerp(angle(.64+.48*guard,0,-.22),weight)
      p.hand.quaternion.slerp(angle(-.16,.17,-.32),weight)
    }
    // One knee leads the cut, the other leg extends to counter the blade.
    p.thigh.quaternion.slerp(angle(lift,-.18,.32+.26*Math.abs(roll)),weight)
    p.knee.quaternion.slerp(angle(-.35-.87*Math.max(0,lift),0,0),weight)
    p.boot.quaternion.slerp(angle(-.71+.39*ease(0,1,lift),-.18,0),weight)
  }

  if(time<0)raiseRiserSword(rig,time+1,chase)
}

// Brace the upper arm forward, then lock the forearm upright. Solve the
// elbow in the chest frame so the long beam stays vertical through the hold.
function raiseRiserSword(rig:MechRig,t:number,chase:boolean){
  const brace=ease(0,.35,t)*(1-ease(.76,1,t))
  const lift=ease(.20,.45,t)
  const gn=rig.raiser!
  rig.frame.quaternion.slerp(angle(chase?1.43:0,0,0),brace)
  rig.chest.quaternion.slerp(angle(.05,.22,.04),brace)
  rig.head.quaternion.slerp(angle(.11,-.23,-.04),brace)
  rig.waist.quaternion.slerp(angle(.03,-.12,-.04),brace)
  for(const [i,p] of rig.sides.entries()){
    const right=p.side>0
    p.shoulder.quaternion.slerp(angle(-.06,-.24,.06),brace)
    gn.drives[i].drive.quaternion.slerp(angle(0,0,.51),brace)
    gn.drives[i].binder.quaternion.slerp(angle(-.27,.36,.01),brace)
    if(right){
      p.arm.quaternion.slerp(angle(.73+.94*lift,.41,-.02),brace)
      aim.copy(rig.chest.quaternion).multiply(p.arm.quaternion).invert()
      aim.multiply(angle(1.52+1.622*lift,.67,0))
      p.elbow.quaternion.slerp(aim,brace)
      p.hand.quaternion.slerp(angle(0,-.38,0),brace)
    }else{
      p.arm.quaternion.slerp(angle(-.24,-.29,.36),brace)
      p.elbow.quaternion.slerp(angle(1.95,-.53,-.22),brace)
      p.hand.quaternion.slerp(angle(.19,-.52,-.44),brace)
    }
    p.thigh.quaternion.slerp(angle(right?.14:.44,-.33,right?.43:.39),brace)
    p.knee.quaternion.slerp(angle(right?-.23:-.53,0,0),brace)
    p.boot.quaternion.slerp(angle(-.72,-.26,.06),brace)
  }
}
