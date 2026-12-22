// Nightly cockpit glyphs. Use the same six-cell layout as the existing HUD.
// Run with Playwright and CHROMIUM_PATH set as for render-mech-previews.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
const root='public/assets/ui/'
const path=d=>'<path d="'+d+'"/>'
const mirror=d=>path(d)+'<g transform="translate(100 0) scale(-1 1)">'+path(d)+'</g>'
const rotate=(d,n)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+' 50 50)">'+path(d)+'</g>').join('')
const svg=(name,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256" fill="#fff" fill-rule="evenodd"><title>'+name+'</title>'+body+'</svg>\n'
const ring=(x,y,r,i)=>path([r,i].map(n=>'M'+(x-n)+' '+y+'a'+n+' '+n+' 0 1 0 '+(2*n)+' 0a'+n+' '+n+' 0 1 0 '+(-2*n)+' 0').join(' '))
const star=path('M50 32 54 46 68 50 54 54 50 68 46 54 32 50 46 46Z')
const hound=path('M34 40 31 17 44 26H56L69 17 66 40 58 50H42Z M37 31 48 35 46 39 38 36Z M63 31 52 35 54 39 62 36Z M48 42H52L50 47Z')
const frame=mirror('M48 53 32 45 24 49 35 61 46 63Z M36 64 47 66 46 75 29 94 24 94 30 75Z M23 53 30 61 15 79 11 75Z')
const glyphs=[
  ['Kiln Titan · Rising fist',path('M17 44 34 27 29 15 35 7 42 10 43 5 51 5 53 10 59 9 63 16 67 14 73 22 68 37 55 48 51 69 36 63Z M35 25 51 19 60 25 52 25 40 32Z M25 44 32 37 52 53 42 57Z M14 49 36 69 35 82 25 89Z M40 72 51 75 42 96Z M63 48Q90 30 69 4Q103 32 56 74Z')],
  ['Glass Mantis · Crescent cut',path('M9 82Q67 66 88 6Q98 64 9 82Z M80 44Q74 57 59 65Z M4 62Q41 59 68 16Q62 56 4 62Z M10 47 39 15 54 11 42 26Z M11 90Q49 83 68 71L55 84Z')],
  ['Cirrus · Solar lance',mirror('M45 43 25 18 8 27 3 71 22 44 40 56Z M32 40 18 31 11 48 16 26Z M39 59 24 51 14 77 26 67 22 85Z')+path('M50 3 57 34 50 42 43 34Z M50 97 43 51 50 45 57 51Z')+ring(50,44,14,10)],
  ['Rift Hound · Twin wyrm',mirror('M48 64 45 37 34 17 18 11 4 24 27 21 34 32 12 27 21 36 33 39 28 50Z M42 63 14 41 3 58 18 53 13 68 30 61Z')+path('M41 68 50 65 59 68 50 97Z M47 72H53L50 86Z')],
  ['Rift Hound · Pursuit frame',hound+frame+mirror('M28 43 7 12 27 21 31 39 11 67 16 43Z')],
  ['Rift Hound · Excalibur',path('M27 64 71 15 95 5 85 29 37 74Z M36 63 82 18 52 55Z M10 58 24 59 42 77 43 91Z M7 88 20 75 26 81 13 94Z')+ring(28,73,11,6)],
  ['Starweaver · Swarm',rotate('M47 3 59 10 56 33 49 24 43 25Z M48 9 55 13 53 20Z',8)+star],
  ['Starweaver · Full burst',rotate('M46 19 50 1 54 19 50 33Z M57 23 64 14 57 35Z',8)+ring(50,50,18,13)+star],
  ['Red Kestrel · Skiff',mirror('M48 7 33 38 3 57 6 69 38 62 21 87 41 78 48 93Z M43 33 41 54 16 60 38 47Z M12 25 20 21 23 40 16 44Z')],
  ['Red Kestrel · Talon dive',path('M7 7 62 29 94 90 52 68 27 83 38 52Z M52 42 63 45 80 75Z M7 23 26 52 14 64 3 41 16 53Z M44 9 79 22 95 60 73 31Z M42 80 52 72 72 86Z')],
  ['Ion Strider · Redline',ring(34,56,22,15)+ring(34,56,11,6)+path('M39 28 94 6 59 42Z M59 50 93 29 62 61Z M48 80 82 56 56 86 11 93Z M4 58Q2 22 47 14L15 31Z')],
  ['Crimson Reversal · Four cannons',mirror('M3 17 14 11 32 40 25 53Z M24 6 35 5 45 38 37 44Z M24 60 42 43 48 48 48 83 33 72Z M18 64 31 78 18 96Z')+ring(50,60,12,7)],
  ['Crimson Reversal · Frame',frame+mirror('M28 41 6 36 10 23 26 30 32 45Z M28 23 20 7 34 13Z')+path('M36 25 44 15H56L64 25V40L50 50 36 40Z M42 25H58V31H42Z M46 35H54V41H46Z')],
  ['Crimson Reversal · Redline',rotate('M47 3H53L56 25 50 34 44 25Z M48 8H52V21H48Z',6)+rotate('M65 12 74 15 67 33 57 38Z',6)+star+ring(50,50,13,9)],
]
const icons=['strike-freedom-special-v4','strike-freedom-full-burst-v1','infinite-justice-lifter-v1','infinite-justice-assault-v1','00-raiser-trans-am-v1','reborns-cannon-v1','reborns-gundam-v1','reborns-burst-v1']
icons.forEach((file,i)=>writeFileSync(root+file+'.svg',svg(...glyphs[i+6])))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
  const page=await browser.newPage()
  const uri=await page.evaluate(async cells=>{
    const c=document.createElement('canvas'),ctx=c.getContext('2d')
    c.width=768;c.height=512
    for(const [i,cell] of cells.entries()){
      const img=new Image()
      img.src='data:image/svg+xml,'+encodeURIComponent(cell)
      await img.decode()
      ctx.drawImage(img,256*(i%3),256*Math.floor(i/3))
    }
    return c.toDataURL('image/webp',1)
  },glyphs.slice(0,6).map(row=>svg(...row)))
  writeFileSync(root+'mech-skill-icons-v2.webp',Buffer.from(uri.split(',')[1],'base64'))
}finally{await browser.close()}
