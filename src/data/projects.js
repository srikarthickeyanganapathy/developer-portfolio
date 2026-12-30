export const github = 'https://github.com/srikarthickeyanganapathy'
export const email = 'srikarthickeyang@gmail.com'
export const linkedin = 'https://www.linkedin.com/in/sri-karthickeyan-ganapathy-597773261/'

// Each date belongs to the linked GitHub commit, in UTC.
export const projects = [
  {
    name: 'Aethvyr', repo: 'Aethvyr', date: '2026-12-21', sha: 'd6448161f4449a3be4d4fc501a1bb8387c58befd',
    type: 'Browser extension', tools: ['JavaScript', 'WebGL', 'Chrome', 'Firefox'],
    detail: "I wrote a segment scheduler that adjusts how far to fetch ahead. After a seek, the player prioritizes the data needed at the new position. Local diagnostics help isolate playback errors.",
    summary: 'A browser video player with live picture controls, audio tuning and playback history.',
    story: 'It’s hard to judge a subtle change in sharpness when the scene keeps moving. Aethvyr lets you compare the original and enhanced picture on the same frame. It works with local files and supported streams, and remembers where you left off.',
  },
  {
    name: 'Ennel', repo: 'Ennel', date: '2026-11-02', sha: '5cec4303263c754a96abfacba5780e736b746a6e',
    type: 'Mobile & web app', tools: ['Expo', 'React', 'NestJS', 'Prisma'],
    detail: "I separated student and staff endpoints in NestJS. Shared schemas keep validation consistent across the Expo client and React dashboard, while BullMQ handles background work.",
    summary: 'A hostel dining app for students to plan meals and staff to track bookings.',
    story: 'Students can set a regular meal schedule and make exceptions for individual dates. Staff see bookings and attendance in a separate web dashboard. The mobile app, dashboard and API share the same booking rules.',
  },
  {
    name: 'Aethora', repo: 'Aethora', date: '2026-12-21', sha: '42dd822380289ed796dbadd68dedbd4c24f57c61',
    type: 'Cross-platform app', tools: ['Android', 'Windows', 'Voice control'],
    detail: "The remote also supports dictation into search boxes. I distribute the Android app and Windows runtime separately so each device only runs the part it needs.",
    summary: 'An Android remote for a Windows laptop connected to a TV, with Tamil voice commands.',
    story: 'I linked an Android controller with a Windows runtime so a phone can act as a trackpad, directional pad or touch surface. The selected item gives voice commands context on supported sites.',
    site: 'https://srikarthickeyanganapathy.github.io/Aethora/',
  },
  {
    name: 'Smart Agriculture', repo: 'Smart_Agriculture_Monitoring_System', date: '2026-08-21', sha: '939025443c6b2b1c252579d25689f4da4d38e6fd',
    type: 'ML dashboard', tools: ['React', 'Spring Boot', 'FastAPI', 'ML.NET'],
    detail: "I used server-sent events to stream readings through Spring Boot. The field view combines soil data with crop recommendations and highlights the plants that need attention.",
    summary: 'A virtual field for monitoring soil conditions, crop health and disease risk.',
    story: 'I didn’t have field sensors to test with, so I built a simulation in Python. It generates data for individual plants, letting me test the monitoring dashboard and recommendation services against a changing field.',
  },
  {
    name: 'AUG Digital Gold', repo: 'Aug_project_backend', date: '2025-10-01', sha: '32b7148a5ea18b41461a9eea4a3e1da6eb558f5f',
    type: 'Fintech backend', tools: ['Spring Boot', 'Solidity', 'Web3j', 'Razorpay'],
    detail: "I tested the Razorpay webhook separately from the chart updates. This let me trace a purchase through the backend without relying on the browser’s payment screen.",
    summary: 'A backend connecting gold prices, payment processing and digital tokens.',
    story: 'I built the service that connects payment events to token operations. A separate price collection process supplies the historical data for the chart, so the interface can show how the gold price has changed.',
  },
  {
    name: 'Predictive Maintenance', repo: 'Decentralized-Predictive-Maintenance', date: '2024-12-18', sha: 'b198fd30da20160d4b9727c80ae27df5ba5ea800',
    type: 'Industrial IoT', tools: ['React', 'Flask', 'Solidity'],
    detail: "The Flask service handles analysis off-chain. A verifier can hash a record again and compare it with the contract entry to check whether the maintenance history was altered.",
    summary: 'A prototype for predicting machine failures and verifying maintenance records.',
    story: 'I used Python to analyze machine logs and stored hashes of critical maintenance records on Ethereum. That gives two parties a way to check whether a record has changed without publishing the full log.',
  },

  {
    "name": "Ryokai",
    "repo": "Ryokai_backend",
    "date": "2026-12-21",
    "sha": "fa66af3ee6a79c27bf71b141a17a4e19c4c8bd17",
    "tools": [
      "Spring Boot",
      "Java",
      "PostgreSQL"
    ],
    "summary": "A collaborative workspace for personal tasks, organizations and teams.",
    "story": "I designed the backend as a modular monolith. Each operation checks permissions in the active workspace, so access in one team doesn’t grant access in another.",
    "detail": "Task edits and notifications arrive in real time. I also removed idle connection checks so the PostgreSQL instance can sleep between requests."
  },
  {
    "name": "Spectral Reconstruction",
    "repo": "RGB-HyperspectralImage-Conversion",
    "date": "2026-02-11",
    "sha": "2f154850653ac545329f8d137bbbd2b024d63453",
    "tools": [
      "Python",
      "PyTorch",
      "ResNet",
      "PatchGAN"
    ],
    "summary": "A research pipeline that estimates 224 spectral bands from a three-channel photograph.",
    "story": "I paired a ResNet generator with a PatchGAN discriminator. I combined pixel error with spectral-angle and vegetation-index losses to preserve the shape of the estimated spectrum.",
    "detail": "The reconstructed bands feed crop and disease classification experiments. These are model estimates, so they still need validation against measurements from a spectral camera."
  },
  {
    "name": "GATE Forge CS",
    "repo": "GATE-Learning-Platform",
    "date": "2026-12-12",
    "sha": "f233b3176751401688a46c6a67353a548e7befff",
    "tools": [
      "React",
      "TypeScript",
      "IndexedDB",
      "KaTeX",
      "PDF.js"
    ],
    "summary": "A computer science study workspace that keeps a student’s library in their browser.",
    "story": "I connected lecture material, equations and question figures to a shared topic index. Students can move from the course view into rapid revision without searching through PDFs again.",
    "detail": "The bundled guide runs independently. A larger personal library can be indexed locally, and a local model can be shared with my Japanese study tool."
  },
  {
    "name": "JLPT Kanji Master",
    "repo": "Japanese-Learning-Platform",
    "date": "2026-12-12",
    "sha": "d170d3d74c11d77faff3ddab7c9979afe0333a4c",
    "tools": [
      "JavaScript",
      "Python",
      "Spaced review"
    ],
    "summary": "An offline study suite for 613 kanji across JLPT N5, N4 and N3.",
    "story": "I built connected practice modes around the same set of readings, audio examples and vocabulary. A learner can study a character, practice its strokes and revisit it in a quiz.",
    "detail": "Scheduled reviews bring weak cards back into practice. Timed tests survive a reload, and the optional tutor connects to a model on the learner’s computer."
  },
  {
    "name": "Financial Fraud Detection",
    "repo": "financial-fraud-blockchain",
    "date": "2024-10-19",
    "sha": "bec9af2951da8f479c493dec80355d1f5ab8e989",
    "tools": [
      "Python",
      "Pandas",
      "Scikit-learn",
      "Solidity"
    ],
    "summary": "A fraud detection experiment combining synthetic financial records and a local Ethereum network.",
    "story": "I trained a classifier on labeled synthetic transactions and used Python tools to explore how fraud patterns differed from normal activity.",
    "detail": "The contract provides a separate transaction log. I used Ganache for local testing so the classification experiment could run without real payments."
  },
  {
    "name": "Parking Lot System",
    "repo": "Parking-Lot-System-LLD",
    "date": "2025-05-17",
    "sha": "975cfd4b34bcb153c6875f0c5f49fb142a2607ed",
    "tools": [
      "Low-level design",
      "CLI"
    ],
    "summary": "A command-line model of a multi-floor parking garage.",
    "story": "Each floor contains slots for different vehicle types. The allocator finds the first compatible free space and issues a ticket that identifies the assignment.",
    "detail": "Returning a ticket releases the slot. Separate occupancy views let an operator check availability by vehicle type and floor."
  }
]
