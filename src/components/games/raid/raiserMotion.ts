import { Euler, Quaternion } from 'three'
import { sampleJointTrack, contacts } from './justiceMotion'
import type { MechRig } from './mechHullRig'
import { FINISH, SLASH } from './duel'

// Body pitch, twist, roll, blade elevation & sweep, elbow bend, free arm,
// right & left knee lift, and binder spread. Negative time is the camera cue.
// The same release key drives the last cinematic frame and first dash frame.
const assault=[
  [0,   -.38, -.68,  .31, .26, 1.23, .4,1.21, -.23, 1.35, .86],
  // Cross the chest, lift through the return, then roll into a backhand.
  [.09, -.46, -.49,  .21, .51,  .96, .3, .67, -.28, 1.55, .71],
  [contacts[0],-.52,.19,-.14,.03,-.09,.12,-.5, -.45, 1.61,.47],
  [.26, -.26,  .78, -.46,-.53,-1.05, .5,-.62, -.35,  .87, .33],
  [.34, -.06,   .6, -.34,-.91, -.53, .9, -.4,  .67,  .14, .49],
  [contacts[1],.15,-.12,.28,.09,.23,.22,.63, 1.42, -.38,.84],
  [.51,  .22, -.49,  .58, .92,  .81, .4, .86,  1.6, -.28, .94],
  [.59, -.32, -.33,  .39, .25, 1.43, .8, .49, 1.22,  .32, .18],
  [contacts[2],-.29,.36,-.51,0,-.22,.09,-.87,  .11, 1.36,.94],
  [.79, -.31,  .71, -.69,-.27,-1.03, .5,-.71, -.28, 1.52, .81],
  // Pull the rifle back to the ribs, pierce, vault and cleave down.
  [.89, -.14, -.59, -.23, -.2,  .46,1.7,1.32, -.11, 1.21, .24],
  [contacts[3],-.64,.49,.05,.02,-.08,.035,-1,  -.4,  .45,.11],
  [1.05,-.61,  .46,  .12, .11, -.12, .1,-.87, -.53,  .18, .21],
  [1.18, .28, -.38,  .29,1.42,  .35, .6, .53,  .12, 1.47,   1],
  [contacts[4],-.48,.21,-.08,-.07,.06,.12,-.8, 1.45, -.24,.56],
  [1.39,-.63,  .45,  -.3,-1.09,-.46,.22,-.94, 1.63, -.43, .34],
  [FINISH,-.2, .13, -.08,-.65, -.18, .6, .15,  .52, -.15, .31],
]
const cuts=[
  [[.065,-.12,-.62,.27,.71,1.04,.58,.83, -.12, 1.32,.7],
   [.19,-.46,.17,-.14,.02,-.08,.12,-.55, -.43, 1.62,.41],
   [.29,-.28,.62,-.36,-.66,-.94,.39,-.67, -.33, 1.15,.53]],
  [[.075,-.31,.58,-.41,-.95,-.47,.84,-.51, 1.18, -.13,.29],
   [.19,.07,-.08,.25,.07,.13,.16,.52, 1.49, -.34,.73],
   [.31,.18,-.62,.51,1.02,.85,.5,.84, 1.65, -.18,.95]],
  [[.09,-.11,-.63,-.18,-.28,.59,1.66,1.21, 1.34,  .08,.58],
   [.19,-.62,.51,.11,.01,-.08,.04,-1.03,  .58, -.54,.12],
   [.275,-.53,.39,.17,.07,-.17,.17,-.66,  .33, -.48,.22]],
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
  // Carry the lead knee through contact. Let the boots settle a little
  // later than the shoulders as the pilot returns to the flight pose.
  const legs=burst?weight:ease(0,.115,time)*(1-ease(.265,SLASH,time))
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
    // Roll around the hip after pitching the thigh. A tucked shin folds
    // back toward the hip while the trailing leg keeps a long thrust line.
    const tuck=ease(-.25,1.55,lift)
    const bend=.105+1.84*tuck
    const spread=.115+.145*tuck-.06*Math.abs(roll)
    p.thigh.quaternion.slerp(q.setFromEuler(rot.set(lift,-.16*tuck,spread,'ZXY')),legs)
    p.knee.quaternion.slerp(angle(-bend,0,0),legs)
    p.boot.quaternion.slerp(angle(-.69+.26*tuck,-.14,-.07*tuck),legs)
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
