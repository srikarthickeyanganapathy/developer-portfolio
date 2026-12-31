import {projects} from './projects.js'
import {byId} from '../route.js'

// Anchors are in island space after the harbour setback. The artwork illustrates
// software concepts. Technical claims and stack labels come from the project log.
const stations={
  farm:[
    ['Survey Drone','Field simulation',[-3,4,2],'The drone illustrates a virtual survey. A Python simulation generates changing readings for individual plants.',[2,0]],
    ['IoT Field Nodes','Soil sensors',[3.6,2.7,2.5],'Simulated soil readings let me test recommendations and disease risk without physical sensors.',[0,2]],
    ['Central Gateway','Event stream',[-1.2,7,-4],'Spring Boot streams readings to the field view using server-sent events.',[1]],
    ['Windmill Station','Crop dashboard',[0,6.4,-1.3],'The simulated colour sweep represents the field view highlighting plants that need attention alongside crop recommendations.',[0,1]]
  ],
  maintenance:[
    ['Machine logs','Failure prediction',[-3,8,-1.94],'Python analyses machine logs to help predict failures. The stack lights illustrate a simulated check.',[1]],
    ['Diagnostic wheel','Off-chain analysis',[0,5,.5],'Flask runs the analysis off-chain. Only hashes of critical maintenance records go to Ethereum.',[1,2]],
    ['Record verifier','Integrity check',[3,8,-1.94],'A verifier hashes a record again and compares it with the contract entry to detect changes.',[2]]
  ],
  gold:[
    ['Price history','Chart data',[-3,3,.3],'A separate collection process supplies historical gold prices to the chart.',[0]],
    ['Payment dock','Webhook',[0,1.9,4],'I tested the Razorpay webhook independently of chart updates to trace purchases without relying on the payment screen.',[3,0]],
    ['Token vault','Token operations',[0,7.3,-1.4],'The backend connects payment events to digital token operations. The climbing blocks illustrate that handoff.',[1,2]]
  ],
  fraud:[
    ['Transaction source','Synthetic data',[-3.36,5,-3.19],'I explored how fraud patterns differ from ordinary activity using synthetic financial records.',[0,1]],
    ['Risk scanner','Classification',[0,8,-1.94],'A classifier trained on labelled synthetic transactions separates suspicious patterns from normal activity. Coral packets represent simulated flags.',[2]],
    ['Contract ledger','Local Ethereum',[3.36,5,-3.19],'The contract keeps a separate transaction log. Ganache let me test locally without real payments.',[3]]
  ],
  parking:[
    ['Entry barrier','Allocation',[-2.4,2,4.4],'The command-line allocator searches for the first free space compatible with the vehicle type.',[0,1]],
    ['Ticket bay','Assignment',[2,4.88,1.25],'Each ticket identifies a parking assignment. Returning it releases the slot.',[0]],
    ['Occupancy deck','Availability',[0,6.88,1.25],'An operator can check free spaces by vehicle type and floor. The lights show simulated occupancy.',[1]]
  ],
  ennel:[
    ['Student stall','Meal planning',[-3.4,5,-3],'Students set a regular schedule and can make exceptions for individual dates in the mobile app.',[0]],
    ['Booking pot','API rules',[0,5.6,-.6],'NestJS separates staff and student endpoints. Shared schemas keep booking validation consistent across clients.',[2,0,1]],
    ['Staff stall','Attendance',[3.4,5,-3],'Staff use a separate web dashboard to track bookings and attendance. BullMQ handles background work.',[1,2]]
  ],
  aethora:[
    ['Phone relay','Controller',[-3,4.6,-.94],'The Android phone can act as a trackpad, directional pad or touch surface.',[0]],
    ['Voice beacon','Tamil commands',[0,8,-1.94],'The selected item gives voice commands context on supported sites. The remote also supports dictation into search boxes.',[2,0]],
    ['Laptop relay','Runtime',[3,4.6,-.94],'The Windows runtime receives input for a laptop connected to a TV. The phone and laptop software ship separately.',[1]]
  ],
  aethvyr:[
    ['Segment queue','Prefetch',[-3,2,-.38],'The scheduler adjusts how far ahead to fetch. Seeking gives priority to segments needed at the new position.',[0]],
    ['Picture lab','Frame comparison',[0,4,-.25],'Compare the original and enhanced picture on the same frame to judge small changes in sharpness.',[1,0]],
    ['Playback strip','Playback history',[3,7.95,-1.9],'The player remembers where you left off and supports local files and supported streams. Local diagnostics help isolate errors.',[0,2,3]]
  ],
  ryokai:[
    ['Crew access','Permissions',[-3.36,5,-3.19],'Every operation checks the active workspace. Membership in one team grants no access to another.',[0,1]],
    ['Task hub','Real-time updates',[0,8,-1.94],'Task edits and notifications arrive in real time. The backend groups its modules in a single application.',[0,1]],
    ['Quiet harbour','Storage',[3.36,5,-3.19],'Removing idle connection checks lets PostgreSQL sleep between requests.',[2]]
  ],
  spectral:[
    ['RGB input','Reconstruction',[-4.08,5.6,-1.94],'A ResNet generator estimates 224 spectral bands from a three-channel photograph. The seven towers illustrate the spectrum.',[1,2]],
    ['Training peak','Adversarial model',[0,10,-1.94],'I paired the generator with a PatchGAN discriminator and combined pixel, spectral-angle and vegetation-index losses.',[1,3]],
    ['Validation lab','Crop experiments',[4.08,5.6,-1.94],'The estimated bands feed crop and disease classification experiments. They still need validation against spectral camera measurements.',[0,1]]
  ],
  gate:[
    ['Local library','Browser storage',[-3.2,2.3,1.16],'The bundled guide runs independently. Students can index a larger personal library locally in their browser.',[2,4]],
    ['Topic index','Study material',[3.2,4.5,1.16],'The topic index links lecture material, equations and question figures.',[3,4]],
    ['Revision tower','Study workflow',[0,9,-1.94],'Students move from a course to rapid revision without searching through the PDFs again.',[0,1]]
  ],
  kanji:[
    ['Reading lantern','Offline library',[-2,4.54,2.06],'The offline suite covers 613 kanji across JLPT N5, N4 and N3. Practice modes share readings, audio and vocabulary.',[0]],
    ['Stroke pagoda','Practice',[0,8.7,-1.94],'Study a character, practise its strokes and revisit it in a quiz. Timed tests survive a reload.',[0]],
    ['Review lantern','Recall',[2,4.54,2.06],'Scheduled reviews bring weak cards back into practice. An optional tutor connects to a model on the learner’s computer.',[2,1]]
  ]
}
export const islandNodes=Object.fromEntries(Object.entries(stations).map(([key,rows])=>{
  const project=projects[byId[key].project]
  return [key,rows.map(([title,tag,anchor,body,indices])=>({
    id:key+'-'+title.toLowerCase().replaceAll(' ','-'),title,tag,anchor,body,
    lookOffset:[anchor[0]*.74,5.5,11],tools:indices.map(i=>project.tools[i])
  }))]
}))
export const scanIds=Object.values(islandNodes).flat().map(node=>node.id)
export const scanCount=(port,scans)=>port.project===undefined?0:islandNodes[port.id].filter(n=>scans.includes(n.id)).length

const key='voyage.scans.v1'
export function savedScans(){
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    return scanIds.filter(id=>Array.isArray(saved)&&saved.includes(id))
  }catch{return []}
}
export function remember(scans){
  try{localStorage.setItem(key,JSON.stringify(scans))}catch{/* Private browsing can disable storage. */}
}
