export const ports = [
  {id:'home',name:'Open Sea',label:'Home',x:0,z:0},
  {id:'about',name:'Logue Town',label:'About me',x:-22,z:-23},
  {id:'treasure',name:'Compass Cay',label:'Treasure',x:22,z:-26},
  {id:'skills',name:'Workshop Bay',label:'Skills',x:20,z:-117},
  {id:'maintenance',name:'Gearworks',label:'Maintenance',project:5,x:-22,z:-136},
  {id:'gold',name:'Bullion Bay',label:'Digital Gold',project:4,x:21,z:-161},
  {id:'fraud',name:'Ledger Rock',label:'Fraud Detection',project:10,x:-22,z:-181},
  {id:'parking',name:'Ticket Quay',label:'Parking',project:11,x:22,z:-201},
  {id:'farm',name:'Verdant Fields',label:'Smart Agriculture',project:3,x:-20,z:-246},
  {id:'ennel',name:'Ennel Kitchen',label:'Ennel',project:1,x:22,z:-271},
  {id:'aethora',name:'Signal Point',label:'Aethora',project:2,x:-22,z:-296},
  {id:'aethvyr',name:'Cinema Cove',label:'Aethvyr',project:0,x:21,z:-321},
  {id:'ryokai',name:'Crew Harbour',label:'Ryokai',project:6,x:-22,z:-346},
  {id:'spectral',name:'Prism Peak',label:'Spectral Lab',project:7,x:22,z:-371},
  {id:'gate',name:'Forge Academy',label:'GATE Forge',project:8,x:-22,z:-396},
  {id:'kanji',name:'Kanji Garden',label:'Kanji Master',project:9,x:22,z:-421},
  {id:'contact',name:'Fishman Island',label:'Contact',x:-16,z:-495}
]
export const byId=Object.fromEntries(ports.map(port=>[port.id,port]))
export const region=z=>z < -466?'Fishman Island':z < -222?'New World':z < -96?'Grand Line':z < -49?'Reverse Mountain':'East Blue'
export const climb=z=>10*Math.max(0,1-((z+73)/25)**2)**2
export const dive=z=>Math.min(1,Math.max(0,(-z-439)/44))



