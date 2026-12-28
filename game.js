(async () => {
  'use strict';

  const debugEl = document.getElementById('debug');
  function debug(msg) {
    if (debugEl) debugEl.textContent = msg;
    console.log('[Harrow]', msg);
  }
  debug('script started');

  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const DEBUG = new URLSearchParams(window.location.search).has('debug');
  const PI_LIGHT = Math.PI; // r155+ physical light calibration multiplier vs r128 legacy values

  /* =====================================================================
     CASE DATA TEMPLATE
     ===================================================================== */
  const CASE_001 = {
    blurb: '',
    id: '001',
    title: 'Harrow Lane',
    intro: [
      'Harrow Lane. 2:14 a.m. Rain hammering the brick canyon.',
      'Step inside The Lantern. Nell is behind the bar, and the room is still awake.',
      'Pieland, south on Harrow Ave, is still serving.'
    ],
    clues: [
      {
        id: 'body',
        name: 'the body',
        tag: 'VICTIM · THOMAS MERCER',
        p: [0, -1.1],
        note: 'Mercer: pockets turned out, fresh dark oil smear on left cuff',
        t: 'Thomas Mercer, mid-thirties. Pockets turned out, zero defensive wounds. Either he knew his killer, or it was fast. On his left shirt cuff: a clean smear of black engine grease from a warm exhaust or wheel well.'
      },
      {
        id: 'wallet',
        name: 'an empty wallet',
        tag: 'STAGED EVIDENCE',
        p: [-3.6, 1.6],
        note: 'Wallet: cash gone, ID & bar tab cards left behind',
        t: 'Every dollar stripped—yet his driver’s license, union card, and Lantern tab stub sit untouched. A street mugger dumps the leather in the sewer. Whoever staged this wanted the file stamped robbery and closed by dawn.'
      },
      {
        id: 'match',
        name: 'a matchbook',
        tag: 'TRACE · THE LANTERN',
        p: [2.6, 2.8],
        note: 'Matchbook: The Lantern, “1:40” penciled inside cover',
        t: 'A damp matchbook from The Lantern right next door. Inside the flap, penciled in Mercer’s tight script: “1:40 — Booth 4.” Two sulfur matches torn cleanly out.'
      },
      {
        id: 'watch',
        name: 'a cracked wristwatch',
        tag: 'TIME OF DEATH',
        p: [-1.5, -2.5],
        note: 'Gold watch: crystal shattered, hands stopped at 1:52 a.m.',
        t: 'Gold-plated dress watch, crystal spider-webbed against wet cobble. The hands locked hard at 1:52 a.m. Twelve minutes after his meeting inside The Lantern began.'
      },
      {
        id: 'cig',
        name: 'a gold-band cigarette',
        tag: 'FORENSIC TRACE',
        p: [0.95, 0.35],
        note: 'Gold-band Turkish cigarette butt: dry under the eaves',
        t: 'Hand-rolled Turkish tobacco wrapped in a stamped gold band. Half-smoked and crushed out carefully—not tossed in a panic. Only brass downtown buys these by the tin. Captain Rourke smokes them.'
      },
      {
        id: 'tires',
        name: 'fresh tire impressions',
        tag: 'VEHICLE TRACE',
        p: [-1.2, 6.2],
        note: 'Tire tracks: wide heavy-duty municipal cruiser treads',
        t: 'Wide ribbed tread impressions cutting cleanly through the silt—heavier than a cab, wider than a delivery van. Matches the fleet tires issued exclusively to City Hall and Precinct Three coupes.'
      },
      {
        id: 'note_scrap',
        name: 'a torn ledger scrap',
        tag: 'FINANCIAL LEAD',
        p: [-4.4, 0.3],
        note: 'Ledger scrap: “THU $450 H.R. / THU $500 H.R.”',
        t: 'Pinned against the storm-drain grate before the downpour dragged it under. Ruled paper matching a bar register ledger: repeating Thursday payoffs initialed “H.R.”'
      },
      {
        id: 'tape',
        name: 'the loose brick',
        tag: 'HIDDEN AUDIO · OILCLOTH',
        p: [-6.85, -3.55],
        gate: 'brick',
        note: 'Cassette: “IF SOMETHING HAPPENS TO ME” — Rourke payoff confession',
        t: 'Behind the shifted brick beside the rusted fire door, wrapped twice in waxed oilcloth: a micro-cassette labeled in shaky pencil—IF SOMETHING HAPPENS TO ME.'
      }
    ],
    people: [
      {
        id: 'nell',
        name: 'Nell, the bartender',
        p: [13.0, -3.55],
        coat: 0x3b2a31,
        hat: 'hair',
        trust: 45,
        nodes: {
          s: {
            t: '“You the detective? I told the uniforms already—I closed the back curtain and didn’t see nothing. Rain’s too loud tonight.”',
            c: [
              ['Walk me through finding him.', 'find', 5],
              ['You’re covering for someone, Nell.', 'push', -14],
              ['He kept this Lantern matchbook: “1:40 — Booth 4.”', 'match', 10, 'match'],
              ['These Thursday “H.R.” register entries look familiar.', 'ledger', 12, 'note_scrap'],
              ['I found Rourke’s gold-band Turkish cigarette inside Booth 4.', 'booth', 16, 'saw_booth4']
            ]
          },
          find: {
            t: '“Taking bottles to the crate around two. Heard a heavy sedan door shut soft, like someone knew how to keep quiet. When I peeked back, Mercer was crumpled by the grate.”',
            c: [
              ['Was anyone meeting him tonight?', 'brick_hint', 8, null, 45],
              ['Back to the start.', 's', 0]
            ]
          },
          push: {
            t: '“Easy, gumshoe. You lean on me across my own bar, I close up and let the lawyers talk. Ask me something I can answer without catching a bullet.”',
            c: [['Fair enough. Let’s slow down.', 's', 6]]
          },
          match: {
            t: '“…All right. Mercer came every Thursday. Sat in Booth 4 with a little ruled notebook, drank black coffee, left before two. Tonight he looked scared.”',
            c: [
              ['Did he leave anything behind in the alley?', 'brick_hint', 10, null, 50],
              ['Let’s step back.', 's', 0]
            ]
          },
          ledger: {
            t: 'Her cigarette pauses halfway to her lips. “Don’t wave that around my bar. Envelope drops came every Thursday at closing. Captain Rourke signed for them himself.”',
            c: [
              ['Where did Mercer keep his proof?', 'brick_hint', 14, null, 45],
              ['Stay quiet tonight, Nell.', null, 0]
            ]
          },
          booth: {
            t: '“God help us. Rourke told me to burn that coaster. Look—before Mercer left Booth 4, he kept tapping the alley wall by the old red fire door. Checking a loose brick, like it held his life.”',
            set: 'brick',
            c: [['Thanks, Nell. Keep the music playing.', null, 0]]
          },
          brick_hint: {
            t: '“He came alone, mostly. Lately though? He’d step outside right by the old fire door and press his palm against the brick wall—checking something tucked deep inside it.”',
            set: 'brick',
            c: [['I’ll check the wall. Thanks, Nell.', null, 0]]
          }
        }
      },
      {
        id: 'dermot',
        name: 'Dermot Crawhill, Pieland',
        p: [12.4, 34.9],
        coat: 0xb9b2a2,
        hat: 'cap',
        trust: 45,
        nodes: {
          s: {
            t: '“Kitchen’s open, officer. Pie’s fresh. Questions cost extra.”',
            c: [
              ['Coffee, please. Rough night for all of us.', 'warm', 15],
              ['You saw something. Start talking.', 'hard', -20],
              ['Did Thomas Mercer eat here?', 'mercer', 0],
              ['This ledger shows envelopes to “H.R.” I’m not one of his.', 'tell', 30, 'note_scrap'],
              ['I bagged a gold-band cigarette. I’m not here to protect its owner.', 'tell', 30, 'cig']
            ]
          },
          warm: {
            t: '“Manners. Don’t get many after midnight. Sit a minute.”',
            c: [['Did Thomas Mercer eat here?', 'mercer', 5], ['Back.', 's', 0]]
          },
          mercer: {
            t: '“Tommy? Cherry pie, Thursdays. Who’s asking, you or the precinct?”',
            c: [['I want whoever did this. Anything helps.', 'tell', 5, null, 55], ['Back.', 's', 0]]
          },
          hard: {
            t: '“Counter’s closed to that tone. Unless you can show me you aren’t running errands for brass.”',
            c: [['Sorry. It’s been a long night.', 's', 10]]
          },
          tell: {
            t: '“Tommy sat right there, shaking. Said if anything happened, look by the red fire door in Harrow Lane. There’s a loose brick.”',
            set: 'brick',
            c: [['Thank you, Dermot.', null, 0]]
          }
        }
      },
      {
        id: 'frankie',
        name: 'Frankie Doyle, lookout',
        p: [-3.8, 6.8],
        coat: 0x262930,
        hat: 'cap',
        trust: 40,
        nodes: {
          s: {
            t: 'Frankie blows wet cigar smoke into the collar of his wool coat. “Hell of a night for a corpse, pal. I didn’t clock no muggers.”',
            c: [
              ['What car rolled out of this alley?', 'car', 8],
              ['These wide treads scream municipal coupe.', 'tires', 14, 'tires'],
              ['Watch stopped at 1:52. Where were you?', 'watch', 10, 'watch'],
              ['Leave it be.', null, 0]
            ]
          },
          car: {
            t: '“Dark sedan, no taxi dome, idling quiet under the viaduct. High beams killed right as it turned past Mercer Cross-Street.”',
            c: [['Who drove it?', 'who', 6], ['Back.', 's', 0]]
          },
          tires: {
            t: '“Yeah, okay—city fleet steelies. Whitewalls scrubbed dark. Saw a trench coat and brass collar catch the neon around 1:50 before it peeled north.”',
            c: [['You didn’t see a thing, Frankie. Stay dry.', null, 0]]
          },
          watch: {
            t: '“Right under the sodium lamp at 1:52 I heard glass pop. Not a robbery—way too quiet. Two men talking low, then a trunk latch click.”',
            c: [['Appreciate it.', null, 0]]
          },
          who: {
            t: '“I ain’t naming Precinct brass in an open alley with lightning cracking overhead. Check the gutter by the storm drain, detective.”',
            c: [['Fair enough.', 's', 0]]
          }
        }
      }
    ],
    hotspots: [
      { id: 'umbrella', name: 'the umbrella', p: [-2.0, 3.0], sfx: 'click', t: 'A black umbrella, still furled. On a night like this, whoever carried it never got the chance to open it.' },
      { id: 'glass', name: 'the broken glass', p: [2.9, 0.9], sfx: 'click', t: 'Thin glass, ground into the cobbles under the lamp. Someone heard it pop. Whoever stepped on it didn’t stop to look.' },
      { id: 'tommy_place', name: 'the set place', p: [10.8, 33.2], sfx: 'click', t: 'Cherry pie and a full cup, gone cold. Dermot laid Tommy’s place and can’t bring himself to clear it.' },
      { id: 'chair', name: 'the toppled chair', p: [13.7, 0.25], sfx: 'click', t: 'The chair lies where it fell. Whoever got up from here didn’t wait to stand it back up.' },
      {
        id: 'booth4',
        name: 'Booth 4 — Mercer’s table',
        p: [14.8, 0.72],
        sfx: 'click',
        flag: 'saw_booth4',
        altFlag: 'match',
        note: 'Booth 4: cold bourbon, gold-band ash & scratched “1:40” ring',
        t: 'A half-finished bourbon sits sweating beside a brass ashtray crushed with one gold-band Turkish cigarette. Someone waited here—and left before the ice finished melting.',
        tAlt: 'This is the booth from Mercer’s matchbook. Fresh pencil scratches on the coaster, one cold glass of rye, and a gold-band Turkish butt still faintly bitter. Captain Rourke sat right across from him at 1:40.'
      },
      {
        id: 'register',
        name: 'The Lantern cash register',
        p: [11.3, -1.62],
        sfx: 'click',
        flag: 'saw_register',
        altFlag: 'note_scrap',
        note: 'Register tape: recurring Thursday envelope drops marked “H.R.”',
        t: 'The drawer is shut tight, but a curled receipt stub peeks beneath the brass platen. Every Thursday night carries a flat cash line with no drink order attached—initialed “H.R.”',
        tAlt: 'The Thursday lines match the torn ledger scrap from the storm drain dollar for dollar. Nell wasn’t just pouring drinks for the precinct; she was routing their envelope drops.'
      },
      {
        id: 'stage',
        name: 'the quartet stage',
        p: [16.05, 0.25],
        sfx: 'jazz_lick',
        flag: 'heard_stage',
        t: 'The upright piano is still warm from the last set. You brush a low C-minor ninth chord and the muted horn lingers softly over the rain hammering outside.'
      }
    ],
    deductions: [
      { id: 'staged', pair: ['body', 'wallet'], title: 'Staged Mugging', desc: 'Cards left inside the empty wallet and zero defensive wounds prove someone dressed an execution up as a street robbery.' },
      { id: 'window', pair: ['match', 'watch'], title: 'Twelve-Minute Window', desc: 'Mercer entered Booth 4 at 1:40 a.m. and lay dead on the cobble by 1:52 a.m.' },
      { id: 'brass', pair: ['cig', 'tires'], title: 'Precinct Brass Signature', desc: 'Gold-band Turkish tobacco and heavy municipal fleet tires both point directly to Captain Rourke’s unmarked coupe.' },
      { id: 'laundry', pair: ['note_scrap', 'match'], title: 'The Lantern Payoff Loop', desc: 'Mercer’s matchbook links him straight to the Thursday “H.R.” envelopes hidden behind the bar register.' },
      { id: 'silence', pair: ['tape', 'cig'], title: 'Silence Bought in Rain', desc: 'Mercer hid the oilcloth confession tape moments before Rourke confronted him smoking a Turkish butt in Harrow Lane.' }
    ],
    decide: [
      {
        id: 'mugging',
        t: 'Stamp it a mugging gone wrong and close the file.',
        r: () => flags.has('tape')
          ? 'You file the clean lie with Thomas Mercer’s voice pressing warm against your ribs inside your coat pocket. Captain Rourke signs the folder without looking up. Outside, the rain refuses to stop.'
          : 'The file closes neat and dry before sunrise. Too neat. Months from now you’ll still walk past The Lantern wondering what Mercer tucked behind the brick.'
      },
      {
        id: 'open',
        t: 'Keep the file open. Refuse to stamp robbery.',
        r: () => 'Rourke’s jaw locks hard under the precinct fluorescent bulb. “Your funeral, detective.” You leave the Harrow Lane folder unlocked inside your desk drawer—like bait.'
      },
      {
        id: 'press',
        ifFlag: 'tape',
        t: 'Deliver the oilcloth cassette directly to the State Prosecutor.',
        r: () => 'By noon the Thursday ledgers and Booth 4 ashtray are sealed inside State Police crates. When Rourke calls your desk, nobody answers. For the first time all night, thunder feels miles away.'
      },
      {
        id: 'indict',
        ifDed: 3,
        t: 'Present the full red-string indictment against Captain Rourke.',
        r: () => 'Pinning the municipal treads, gold-band ash, twelve-minute timeline, and payoff stubs together leaves the commissioner zero wiggle room. Precinct Three goes silent as plainclothes cars roll beneath the viaduct.'
      }
    ],
    truth: 'Thomas Mercer uncovered Captain Howard Rourke’s two-year payoff ring routed through The Lantern’s back register. Rourke agreed to meet Mercer in Booth 4 at 1:40 a.m., then confronted him in Harrow Lane at 1:52 a.m. beside a dark municipal coupe. After knocking Mercer down, Rourke lingered over the body smoking a Turkish cigarette, staged a mugging by emptying Mercer’s wallet, and drove north—missing the oilcloth cassette Mercer had hidden behind the loose brick beside the old fire door.'
  };

  const CASE_002 = {
    title: 'Dead Signal',
    blurb: 'Night-shift signalman Arthur Vance is slumped in the Hotel Rex lobby phone booth. Question three witnesses, find ten pieces of evidence, and break the alibi.',
    clues: [
      { id: 'timetable', name: 'a torn viaduct timetable', tag: 'LOBBY PHONE BOOTH', p: [2.8, 29.9], note: 'Timetable: three-minute gap circled on the 12:15 run', t: 'Torn from the signalman’s book. Someone ringed a three-minute gap on the 12:15 a.m. run, hard enough to cut the paper.' },
      { id: 'coffee', name: 'a cold coffee cup', tag: 'DINER COUNTER', p: [-14, 28.9], note: 'Diner cup: black tea dregs, Vance’s tab signed 11:55', t: 'A coffee cup holding the dregs of cold black tea, with a bitter film. Under the saucer, Vance’s tab, signed at 11:55 p.m.' },
      { id: 'fuse', name: 'a grease-stained fuse', tag: 'SIGNAL BOX', p: [-8, 20.8], note: 'Blown fuse: feeds the diner lights and signal box', t: 'Blown and black with freight grease. The stencil shows its circuit also feeds the diner’s fluorescent tubes.' },
      { id: 'key204', name: 'a brass room key, 204', tag: 'RED PHONE BOOTH', p: [-3.6, 1.6], flag: 'key204', note: 'Key #204 found outside the hotel', t: 'A heavy brass key on a Hotel Rex fob, dropped in the phone booth’s coin tray.' },
      { id: 'elevmark', name: 'the elevator indicator mark', tag: 'BRASS CAGE', p: [3.3, 26.4], cab: true, note: 'Elevator: fresh grease, stop pin tripped, three-minute stall', t: 'Fresh grease on the dial and a tripped stop-switch pin. The cab stood between floors for about three minutes tonight.' },
      { id: 'teacup', name: 'a spilled teacup', tag: 'ROOM 204', p: [-1, 29.6], floor: 1, req: 'key204', lock: 'Room 204 is locked.', note: 'Room 204: spilled black tea, bitter residue', t: 'Black tea soaked into the rug and a crust in the cup that smells sharply bitter. Vance drank his last cup up here.' },
      { id: 'latch', name: 'a forced window latch', tag: 'ROOM 204', p: [1.5, 30.3], floor: 1, req: 'key204', lock: 'Room 204 is locked.', note: 'Latch forced from the inside', t: 'The latch is bent, but the sill dust is brushed outward. Nobody came in this way.' },
      { id: 'register', name: 'the guest register page', tag: 'FRONT DESK', p: [-4.5, 28.9], req: 'broke_alibi', lock: 'Elias keeps the register shut. Break his alibi first.', note: 'Register: Room 204 written down as vacant', t: 'In Elias Ward’s neat hand, Room 204 is marked vacant all night.' },
      { id: 'switchboard', name: 'the switchboard recording', tag: 'AUDIO · HOTEL DESK', p: [-2.8, 28.9], note: 'Tape: freight horn and scissor gate at 12:16', tapeFlag: 'heard_gate', tape: '12:16 a.m. A freight horn, long and close. Under it, the clank of a scissor gate drawn shut.', t: 'The hotel switchboard was left recording. Play it.' },
      { id: 'matchbook', name: 'Frankie’s old matchbook', tag: 'BOOTH 4', p: [14.8, 0.72], note: 'Matchbook: from the Mercer night, long stale', t: 'Swollen, faded, and left from the Mercer case. It was wedged here long before tonight.' }
    ],
    hotspots: [
      { id: 'door204', name: 'the door to Room 204', tag: 'ROOM 204', p: [-2.5, 27.5], floor: 1, t: 'Locked. Someone on this floor has no wish to be visited.', altFlag: 'key204', tAlt: 'The brass key turns. The door swings in.' }
    ],
    people: [
      { id: 'elias', name: 'Elias Ward, night clerk', p: [-1, 29.2], trust: 40, nodes: {
        s: { t: '“Vance never went upstairs. And that elevator hasn’t moved since eleven.”', c: [['Who else was on the desk?', 'alone', 3], ['The cage says it stalled for three minutes.', 'broke', -10, 'broke_alibi'], ['I’ll be back.', null]] },
        alone: { t: '“Only me. Quiet night, apart from the trains.”', c: [['Go on.', 's']] },
        broke: { t: 'Elias stops polishing the bell. “That cage sticks. It... it sticks.”', c: [['We’ll see.', null]] } } },
      { id: 'clara', name: 'Clara, diner waitress', p: [-11, 29.7], trust: 45, nodes: {
        s: { t: '“Lights blinked at midnight on the dot. I looked at the clock.”', c: [['This fuse says otherwise.', 'true', 8, 'fuse'], ['Did Vance pay up?', 'tab', 4], ['Thanks.', null]] },
        true: { t: '“All right. 12:16. I was out back on my break when I shouldn’t have been.”', set: 'clara_true', c: [['That helps.', null]] },
        tab: { t: '“Signed at five to twelve, then crossed to the Rex.”', c: [['Go on.', 's']] } } },
      { id: 'nell', name: 'Nell, the bartender', p: [13.0, -3.55], trust: 55, nodes: {
        s: { t: '“Arthur? Never touched coffee. Black tea at the diner, every shift.”', c: [['Even from a coffee cup?', 'cup', 5], ['Thanks, Nell.', null]] },
        cup: { t: '“Diner’s only got the one kind of cup, detective.”', c: [['Noted.', null]] } } }
    ],
    deductions: [
      { id: 'stall', pair: ['timetable', 'elevmark'], set: 'broke_alibi', title: 'The Three-Minute Stall', desc: 'The cab stood between floors during the 12:15 run. Elias’s alibi is false.' },
      { id: 'blackout', pair: ['fuse', 'timetable'], title: 'Lights Out on the 12:15', desc: 'The train pass and the blown circuit cover the same minutes.' },
      { id: 'upstairs', pair: ['coffee', 'teacup'], title: 'Poisoned Upstairs', desc: 'Alive at 11:55, then a bitter second cup in Room 204.' },
      { id: 'carried', pair: ['elevmark', 'switchboard'], title: 'Carried Down', desc: 'The gate at 12:16 is Elias bringing the body to the lobby.' },
      { id: 'vacant', pair: ['register', 'key204'], title: 'The Room That Wasn’t Vacant', desc: 'The register lies about the room this key opens.' },
      { id: 'staged', pair: ['latch', 'teacup'], title: 'A Staged Break-In', desc: 'The latch was forced from inside to invent an intruder.' }
    ],
    decide: [
      { id: 'heart', t: 'Record it as heart failure.', r: () => 'The night clerk signs the statement for you. The freight crates keep arriving light.' },
      { id: 'open', t: 'Hold the file open.', r: () => 'You leave Vance’s file unsigned and put a uniform on the signal box. Elias watches from the desk.' },
      { id: 'ward', t: 'Charge Elias Ward.', ifDed: 3, r: () => deductions.has('upstairs') && deductions.has('carried') ? 'The tea, the gate and the stall hold together. Elias Ward is convicted before the spring timetable changes.' : 'Ward is charged, but without proof of where Vance drank and how he came down, the jury splits.' }
    ],
    truth: 'Elias Ward poisoned Arthur Vance’s tea in Room 204 to bury the freight-crate tampering Vance had seen from the signal box, then brought him down in the cage, stalling it three minutes while the night train covered the noise.'
  };
    const dockRooms=[
    ['ST. JUDE’S',-44,-20,-20,-4,-32,0xc1ffff],
    ['SALT & ANCHOR',-12,10,-18,-4,-1,0xffac53],
    ['KESTREL  /  A',-26,-2,2,16,-14,0x83e6cb],
    ['COLD STORE  /  B',12,38,2,16,25,0xff902e],
    ['MARROW',24,31,26,32,27.5,0xffba6a]
  ].map(([name,x1,x2,z1,z2,door,color])=>({name,x1,x2,z1,z2,door,color}));
  function interview(id,name,p,opening,ask,answer,proof,press,reply){
    return {id,name,p,trust:45,nodes:{
      s:{t:opening,c:[[ask,'account',6],[press,'challenge',-7,proof],['Leave',null]]},
      account:{t:answer,c:[['One more thing…','s'],['Thank you.',null]]},
      challenge:{t:reply,set:id+'Pressed',c:[['Back','s'],['Leave',null]]}
    }};
  }
  const CASE_003={
    id:'003',title:'Glass & Iron',
    blurb:'Calder Slip Docks. A roof gives way at 1:40 a.m. Beneath it lies Julian Marsh, rare-goods appraiser and insurance adjuster. Check dispatch behind you or follow the avenue south to Kestrel. Twelve exhibits. Four witnesses.',
    clues:[
      ['stopped','Stopped Pocket Watch','KESTREL · BODY',-14,10,.35,'Hands jammed at 1:18 AM.','Marsh’s watch is crushed against a flagstone. The second hand stopped mid-tick. Every witness remembers glass breaking at 1:40.'],
      ['dry','Clean, Dry Glass Shard','KESTREL · COAT',-15.35,10,.36,'Dry packing glass in his pocket.','A thin sliver tucked into the lining. Its bevel fits the broken display crate beside him. The roof panels are thick, wired and slick with rain.'],
      ['log','Smudged Gatehouse Logbook','SALT & ANCHOR · BOOTH',4,-13,1,'Gate entries overwritten from 1:10.','Two rounds in the same wet ink. A coffee ring runs under both signatures. Ask Kowalski who bought the second cup.'],
      ['radio','Harbor Radio Log Tape','STATION · DISPATCH',-10,-31,4,'Channel check on the dispatch reel.','Dispatch recorded the live channel test on the Marrow’s fixed wheelhouse set. Play the reel to check the skipper’s alibi.',{tapeFlag:'checked',tape:'“One eighteen A.M. Marrow checking in. Captain Rook on the bridge. Reading you clear.”'}],
      ['manifest','Torn Freight Manifest','B · LOADING DESK',17,7,1,'Marrow → B → A vaults. M. Lind.','A carbon copy under the blotter. Crate K17 holds botanical poisons and antiquities omitted from customs papers. Marsh pencilled “Half for me or the insurer gets this.”'],
      ['iou','Threatening IOU Note','MARROW · WHEELHOUSE',29,30,1,'Marsh owes Rook £600.','“Pay by dawn or I’ll take it out of your hide.” Underneath, Julian Marsh signed for the debt. The captain had a reason to find him tonight.'],
      ['seal','Brass Crate Seal','MARROW · DECK LOCKER',21,34,1,'K17 matches the broken display crate.','The cut lead wire is still threaded through a brass Kestrel seal. The other half hangs from the wreckage by Marsh.'],
      ['stub','Wet Ferry Ticket Stub','WEST SLIP · LADDER',-35,32,.16,'Last ferry punched at 12:50 AM.','A stranger could have taken the skiff. But the stub is for an arrival, and the painter is still knotted tight.'],
      ['injury','Preliminary Injury Note','ST. JUDE’S · TRIAGE',-37,-12,1,'Serrated pipe-wrench blow before fall.','Dr. Varga drew two parallel jaw marks. The fatal skull injury preceded the fall. None of the glass cuts bled.'],
      ['boiler','Boiler Catwalk Key','KESTREL · FERN BEDS',-23.6,13,.24,'Lind’s key opens the east ladder gate.','A brass key under a seed tray. The tag says “M. LIND • BOILER & UPPER WALK”. Use E at the ladder by the east wall.',{flag:'boiler'}],
      ['wrench','Greased Pipe Wrench & Bolt Wrapper','KESTREL · RAFTERS',-14,7,3.12,'Blood in the jaws. Rail wiped clean.','A heavy iron wrench wrapped in oily paper marked “roof bolt”. One bloody tooth. A green thread from Lind’s work glove caught on the freshly wiped railing.',{floor:1}],
      ['sheet','Harbor Beacon Maintenance Sheet','PIER 7 · SIGNAL POST',-4,36,1,'Dark sweep 1:39–1:40. Lind signed.','The lamp went dark for a one-minute service interval. M. Lind acknowledged the notice yesterday. A bolt dropped through a cracked pane then would be invisible from the quay.']
    ].map(([id,name,tag,x,z,y,note,t,extra])=>({id,name,tag,p:[x,z],y,note,t,...extra})),
    people:[
      interview('lind','Maren Lind · Botanist',[-6,12],'“Softly, please. These beds are mine. I was tending the boiler until the glass went at twenty to two.”','Who had access above the beds?','“Only the caretaker. That would be me. I keep the key behind the west ferns.”','wrench','Your glove snagged on the rail.','“He wanted half. Half of everything I’d brought through that vault. You know what a collection like this costs?”'),
      interview('tom','Tomasz Kowalski · Night watch',[2,-13],'“Been on my feet sixteen hours. Gate was covered. It’s all written down.”','What woke the street?','“Roof went at one forty. Could hear it over the band.”','log','Two cups and two wet signatures?','“All right. Left the gate at ten past one for coffee with Rook. He ran back for the channel check. I filled in both rounds later.”'),
      interview('rook','Captain Gideon Rook',[21,23],'“I’ve had salt on my boots since midnight. Never left this deck.”','Who takes delivery?','“Cold store first. Lind collects after the customs men go home. Try the locker aft.”','iou','You threatened Marsh over a debt.','“Six hundred he owed me. I took coffee ashore, sure. But dispatch had me on the set when he died. Go up the station stairs.”'),
      interview('varga','Dr. Nadia Varga',[-34,-12],'“If you’re here about Marsh, my preliminary note is on the triage desk.”','Did the glass kill him?','“The glass came last. Look for a heavy tool with toothed jaws.”','injury','Could he have fallen first?','“No. One clean strike from above ear level, then the fall. Check the walk above the body.”')
    ],
    hotspots:[{name:'ladder gate',p:[-6,8.7],ladder:true},{name:'iron ladder',p:[-6,7],floor:1,ladder:true}],
    deductions:[
      ['delay','stopped','sheet','Twenty-two minutes','Marsh fell at 1:18. Lind knew the lamp would go dark before the 1:40 crash.'],
      ['weapon','injury','wrench','The teeth fit','Varga’s sketch matches the wrench on the upper walk. Lind’s glove caught at the rail.'],
      ['alibi','radio','iou','A voice on the wire','The debt gave Rook motive. The fixed set puts him aboard at 1:18.'],
      ['route','manifest','seal','The K17 shipment','Lind diverted undeclared cargo from the tug through B. Marsh wanted half.'],
      ['scene','dry','wrench','Glass after iron','The indoor crate supplied the dry glass. A roof bolt supplied the sound of a break-in.'],
      ['gate','stub','log','A gap at the gate','The ticket predates the missing rounds. It proves no burglar escaped.'],
      ['access','boiler','sheet','Caretaker’s privilege','Lind had both the key and advance notice of darkness.']
    ].map(([id,a,b,title,desc])=>({id,pair:[a,b],title,desc})),
    decide:[
      {id:'theft',t:'Record a fatal burglary.',r:()=>deductions.has('scene')?'You bury the evidence of staging. By morning the vault is empty.':'The ferry men spend a week chasing a passenger who never left.'},
      {id:'captain',t:'Arrest Rook for the debt.',r:()=>flags.has('checked')?'Dispatch plays the recording in court. Rook walks.':'A debt buys you a warrant. The harbor radio log costs you the case.'},
      {id:'lind',ifDed:3,t:'Charge Maren Lind with murder.',r:()=>['weapon','delay','route','alibi'].every(k=>deductions.has(k))?
        'The times, the wrench and K17 hold up in court. Lind goes down for murder. '+(deductions.size===7&&CASE.clues.every(c=>examined.has(c.id))?'Customs recovers every missing antiquity. The watchman corrects his log under oath.':'Customs seals the vault pending a second inquiry.'):'The prosecutor sends the file back. Tie the weapon, timing and cargo together and rule out Rook.'}
    ],
    truth:'Maren Lind smuggled botanical poisons and antiquities aboard Marrow through Warehouse B into Kestrel’s vaults. Marsh demanded half. At 1:18 AM she struck him with a pipe wrench on the catwalk, sending him over the rail. She spent 22 minutes breaking an indoor crate and wiping the rail. At 1:40, under cover of the beacon blackout, she dropped a bolt through a cracked roof pane.'
  };
  const docks=()=>CASE===CASE_003;
  // Slack Water. Coordinates are metres, north is negative Z.
  const sable=()=>CASE===CASE_004;
  const case4Rooms=[
    ['City Infirmary',-91,-41,24,18],['Conservancy',-48,-40,32,22],
    ['City Hall',0,-61,28,20],['Finch’s Tobacco',28,-37,16,14],
    ['Hotel Regent',61,-44,30,22],['Evening Ledger',100,-39,22,16],
    ['Gauge House',3,-10,5,7],['Lock House',-91,38,18,14],
    ['Pump Station 2',-63,40,22,16],['No. 9',-19,42,12,14],
    ['Union Hall',37,41,24,18],['Steam Laundry',6,65,26,16],
    ['St. Brigid’s',93,44,32,24]
  ].map(([name,x,z,w,d],i)=>({name,x,z,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,front:z+(i<6?d:-d)/2}));
  const case4Sites=case4Rooms.map(r=>[r.name,r.x,r.front]).concat([
    ['Founders’ Bridge',0,0],['Weir & boom',-105,0],['Customs Lift',76,0],['Viaduct',110,20],
    ['Cutler’s Alley',-34,35],['Soup market',7,36],['Assize Square',0,-40],['Window display',59,30]
  ]);
  const case4People=[
    ['sayle','Dr. Conrad Sayle',-54,-42,1],['crane','Lionel Crane',67,-43],
    ['rosa','Rosa Quint',-1,-19],['bram','Bram Tully',-95,40],
    ['pip','Pip',-32,37],['cass','Cass Merriman',105,-39],
    ['vail','Augustin Vail',-37,-36],['nell4','Nell',33,41],
    ['frank4','Frankie Doyle',-4,10],['dermot4','Dermot Crawhill',55,-46]
  ].map(([id,name,x,z,floor=0])=>({id,name,p:[x,z],home:[x,z,floor],floor,trust:45,person:true}));
  const case4Evidence=[
    ['statement','Police statement','Founders’ Bridge',-4,-4,'Frankie “saw her climb” at 11:10.','Monday. Yellow coat, north parapet, 11:10 PM. “Climbed” is typed over a shorter word. The soot beside the chalk cross has no scuff in it. At 6:20 the boom caught her far to the west.'],
    ['second','Page two','City Infirmary',-96,-42,'A farewell found inside the oilskin.','“I cannot go on putting my name to it. By the time you act, I will be where you cannot overrule me. You taught me better. M.” A torn edge at the top. No salutation.'],
    ['slip','Coroner’s carbon','City Infirmary',-86,-42,'Clear water in the lungs. A blue trace.','No silt, no weed. The coroner has written “ink?” by a blue stain. Monday’s Sable was the colour of stewed tea. Maud’s spectacle case is empty.'],
    ['table','Printed tide table','Sayle · upper office',-54,-42,'Printed slack water at 1:40 AM.','Conservancy prediction for both nights. Eastward ebb until 1:40 AM, then the flood runs west to the weir. Sayle has underlined the same hour twice.'],
    ['drum','Gauge drum','Gauge House',3,-9,'Monday’s trace bottoms out at 12:58.','The pen made this line on its own. Monday into Tuesday. A low at 12:58, then a steady climb. The tide turned forty-two minutes before the printed hour.'],
    ['barge','Patience log','Customs Lift',79,0,'“1:02. Swung. Early.”','The coal skipper sleeps with his head against a bollard. Every turn wakes him. He drew the bow facing east beside the entry.'],
    ['chalk','Pip’s chalk wall','Cutler’s Alley',-35,35,'Water rising by 1:00. A lantern at 1:10.','Monday’s marks climb in five-minute strokes. Beside 1:10 is a small yellow lamp. You copy the column before the rain takes it.'],
    ['book','Satchel & gauge book','Soup market',8,36,'Maud copied the order at 8:45.','Under oilcloth, a year of readings. “In a surge the flood comes early. At the printed slack the head will already be against us. Open Three then and people die.” She has pencilled Tuesday twice.'],
    ['order','Sluice order','Lock House',-87,40,'Open Sluice 3 tonight at 1:40. C.S.','Monday’s order, effective Tuesday night into Wednesday. “Test controlled inundation of the Shallows at slack water.” Signed C.S. No evacuation attached.'],
    ['brick','Five crates of brick','Pump Station 2',-68,40,'Vance’s light freight. No pumps fitted.','Beneath five false lids, broken brick. The freight numbers match Arthur Vance’s light loads. A Dockland stamp, then a torn corner where the carrier’s name should be.'],
    ['specs','Maud’s spectacles','Model river',-48,-36.85,'Blue dye in the hinges under the tiny bridge.','One temple is repaired with thread from her pencil cord. The blue flecks match the coroner’s drawing. These lenses lay beneath Founders’ Bridge, in water six inches deep.'],
    ['first','Half of page one','Model Room stove',-60,-47,'To Sayle. Resignation for the State Inquiry.','“Dear Dr. Sayle, I resign my post as gauge keeper. Tomorrow I shall put the true readings and your order before the State Inquiry…” The torn edge fits page two.'],
    ['meter','Meter card','Model Room',-36,-47,'Model pumps on at 11:48 PM.','The meter shows both pumps at full draw just before midnight. Engineer on duty, C. Sayle. He ran the flood with Maud standing beside him.'],
    ['call','Switchboard slip','Hotel Regent',54,-39,'12:15 AM. Conservancy to Suite 6.','Operator’s spike, after midnight. Dr. Sayle asked for Commissioner Vail by name. The line was open for ninety seconds.'],
    ['laundry','Laundry ticket','Steam Laundry',6,66,'6:50 Tuesday. C.S. Both cuffs blue.','A gentleman’s white shirt, initials under the collar. The laundress tried both cuffs with soap. “Customer asks for it boiled.”'],
    ['fund','Fund ledger','City Hall',-5,-62,'Thursday deposits of $450 and $500.','The Commissioner’s Benevolent Fund paid for the Model Room. Two familiar amounts, every Thursday. There’s another regular credit, initialled by a member of the State Inquiry.'],
    ['tobacco','Tobacco book','Finch’s Tobacco',29,-38,'Vail’s gold-band tins collected by Rourke.','Gold-band Turkish by the tin. Standing account, A. Vail. “Collected by H. Rourke” for two years. A different hand has signed the last six months.']
  ].map(([id,name,tag,x,z,note,t])=>({id,name,tag,p:[x,z],note,t,y:1,floor:id==='table'?1:0}));
  const case4Trails=[
    ['boat','moored launch',-5,3,'Her bow points west into the current. Foam runs east to Dockland. The boom that caught Maud is upriver.'],
    ['boom','weed line on the boom',-103,2,'A child’s boot, a crate and a hundred wet votes. The chain only gathers flotsam on a rising tide. Monday’s weed is above your belt.'],
    ['plates','room service docket',62,-50,'Suite 6. Three plates, not two. No cherry. The steward has drawn a small umbrella by the third place.'],
    ['row','broken umbrella',69,-50,'Crane’s silver ferrule. The clipping dates his public row with Maud to a week ago.'],
    ['note','Rosa’s note',40,45,'“You’ll go under with the rest of us.” Written after Monday’s 9:30 argument. She wrote “us”.'],
    ['wet','Bram’s soaked trousers',-95,35,'Weed inside the cuffs. A receipt for clearing the boom is still in the pocket. His boots stand laced beside a cold kettle.'],
    ['draft','killed front page',96,-40,'Maud brought the order here at 10:20. A red line through it. UNPROVEN. The same story is in the drawer, freshly typed.'],
    ['notices','purchase notice',34,32.6,'Compulsory purchase under the Flood Risk Report. Dated 2 October.'],
    ['risk','Flood Risk Report',44,41,'River Conservancy. Flood Risk Report. Published 23 October.'],
    ['bags','light sandbags',-24,30,'A kick splits the seam. A pale fan of sawdust floats across the stones.'],
    ['portrait','framed photograph',-44,-44,'A girl of twelve leans over the miniature river. On the back, in Sayle’s hand, “Maud, my best reader.”'],
    ['tin','black ribbon and tea tin',110,21,'Wired to the signal post. “For Arthur Vance. The last man to weigh the empties.”'],
    ['scheme','architect’s glass case',4,-54,'The proposed embankment. Towers, strollers, no Shallows. On the glass, in someone’s breath, WHERE DO THEY GO.'],
    ['blue','bottle of tracing dye',-59,-34,'A wet cobalt ring on the shelf. The label says two drops to a gallon.'],
    ['stair','river stair',-45,-19,'A yellow thread on the iron. Maud’s key turned in the door at 11:25. On the landing, a long scrape leads down to the water.']
  ].map(([id,name,x,z,t])=>({id,name,p:[x,z],tag:'FIELD NOTE',t,floor:id==='portrait'?1:0,trail:true}));
  const CASE_004={
    id:'004',title:'Slack Water',
    blurb:'Tuesday, 10:40 PM. They say Maud Ellery jumped from Founders’ Bridge. The river carried her upstream. Before the polls open, find out how she got there and what’s coming for the Shallows.',
    clues:case4Evidence,people:case4People,hotspots:[...case4Trails,
      {p:[-36,-34],name:'Go up to Sayle’s office',stairs:true},{p:[-36,-34],floor:1,name:'Go down to the model',stairs:true}],
    deductions:[
      ['against','statement','table','Against the current','A jump at 11:10 would have carried her east. The boom is west.'],
      ['early','drum','barge','The river turned early','The flood was already moving west. She entered the Sable after 12:58.','chalk'],
      ['model','slip','specs','Not the Sable','Clear water, tracing dye and the spectacles put her death in the model.'],
      ['resign','second','first','The page before','She was leaving for the Inquiry. The farewell was a resignation.'],
      ['night','meter','call','Night work','Sayle ran the model that night and reported to Vail.'],
      ['plan','order','brick','A flood to order','Someone scheduled a flood and made sure there would be no pumps.'],
      ['money','fund','tobacco','Thursday’s city','The Lantern’s envelopes paid for the model through Vail’s fund.']
    ].map(([id,a,b,title,desc,alt])=>({id,pair:[a,b],title,desc,alt})),
    decide:[
      ['accident','Misadventure','The Scheme passes. By Christmas the new model has towers where the Shallows stood.'],
      ['blame','Charge Lionel Crane','Crane takes the charge in silence. To explain Suite 6 he would have to explain what he was buying.'],
      ['engineer','Charge Dr. Sayle','Sayle confesses and carries the whole thing alone. Vail scrapes home by a handful of votes.'],
      ['both','Charge Sayle and Vail','The ballot is suspended. Crane repeats “Use the river” under oath. The State Inquiry opens the fund books. Its first witness recognises his own initials.']
    ].map(([id,t,result])=>({id,t,r:()=>result})),
    truth:'Just after midnight Sayle drowned his pupil in the model. At 1:10 he put her in the Sable, trusting the printed ebb. The flood had turned early. The same mistake that brought Maud back would send the river through the Shallows.'
  };
  const CASES = [CASE_001, CASE_002, CASE_003, CASE_004];
  let CASE = CASES[0];

  /* =====================================================================
     CORE STATE & DOM HELPERS
     ===================================================================== */
  const $ = id => document.getElementById(id);

  // The file picker is interactive before any district or audio buffers are built.
  const beginBtn=$('btn-begin'),picks=document.querySelectorAll('.case-pick');
  const blurb=document.querySelector('#ov p:not(.sub)'),help=document.querySelector('#ov p.sub'),originalHelp=help.innerHTML;
  CASE_001.blurb=blurb.innerHTML;
  let chosen=3,chosenAudio=null;
  function pick(i){
    chosen=i;
    picks.forEach((o,n)=>o.setAttribute('aria-pressed',String(n===i)));
    document.querySelector('#ov h2').textContent='Case 00'+(i+1);
    document.querySelector('#ov h1').textContent=CASES[i].title;
    blurb.innerHTML=CASES[i].blurb;
    help.innerHTML=i===3?'WASD move · Mouse look · Shift hurry · E interact · P map &amp; wait<br>Tab / N deductions · F report · J sound · Esc close<br>Time pauses while reading, talking or consulting the map.':originalHelp;
  }
  picks.forEach((o,i)=>o.onclick=()=>pick(i));
  pick(3);
  await new Promise(resolve=>{
    beginBtn.onclick=()=>{
      beginBtn.disabled=true;picks.forEach(o=>o.disabled=true);
      beginBtn.textContent='Opening case…';
      try{chosenAudio=new (window.AudioContext||window.webkitAudioContext)();if(chosenAudio.state==='suspended')chosenAudio.resume().catch(()=>{})}catch(e){}
      requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
    };
  });
  CASE=CASES[chosen];
  const flags = new Set();
  const notes = [];
  const deductions = new Set();
  const examined = new Set();
  const witnessTrust = {};
  const keys = {};

  let mode = 'title';
  let nt = null;
  let opts = [];
  let near = null;
  let selectedPin = null;
  let activeClue = null;
  let cassettePlayed = false;
  let brickOpen = 0;

  const baseFogDensity = 0.012;
  let camYaw = 0;
  let camZoom = 1;
  let audioMuted = false;
  let actx = chosenAudio;
  let tapeTimers = [];
  let introTimers = [];
  let toastTimer = null;

  let insideBlend = 0;
  let pieBlend = 0;
  let doorOpenAngle = 0;
  let doorBellPlayed = false;
  let curLocation = 'HARROW LANE';
  let labActive = false; // start with plain renderer so the scene is always visible

  let talkBlend = 0;
  const closePos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();
  const ownLook = new THREE.Vector3();
  const posed = [];
  const aimNdc = new THREE.Vector2(0, 0);
  const aimRay = new THREE.Raycaster();
  const shadowGrounds = [], shadowWalls = [], streetLamps = [], parkedCars = [];
  function receiveOn(mesh, label, zone = 'street') {
    mesh.receiveShadow = true;
    mesh.userData.surface = {label, zone, box: new THREE.Box3()};
    shadowGrounds.push(mesh);
    return mesh;
  }
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const aimHit = new THREE.Vector3(0, 0, 2);

  let lanternDoorPivot = null;
  let lanternSouthWallMat = null;
  let lanternRoofMat = null;
  let barFan1 = null;
  let barFan2 = null;
  let barBassGroup = null;
  let barCymbalMesh = null;
  const barPianoKeyMeshes = [];
  let barLampLights = [];

  CASE.people.forEach(p => { witnessTrust[p.id] = p.trust; });

  /* =====================================================================
     PROCEDURAL PBR CANVAS TEXTURES (SRGBColorSpace for albedo maps)
     ===================================================================== */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }
  function colorTex(cv, rx = 1, ry = 1) {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    if (rx !== 1 || ry !== 1) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    return t;
  }
  function linearTex(cv, rx = 1, ry = 1) {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.NoColorSpace;
    if (rx !== 1 || ry !== 1) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    return t;
  }

  function makeCobbleTextures() {
    const [c, ctx] = makeCanvas(512, 512);
    const [bc, bctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#0e1116'; ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#181818'; bctx.fillRect(0, 0, 512, 512);
    const rows = 14, cols = 10, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off + 2, y = r * rh + 2;
        const tone = 24 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${tone},${tone + 3},${tone + 8})`;
        ctx.fillRect(x, y, cw - 4, rh - 4);
        const bt = 130 + Math.floor(Math.random() * 90);
        bctx.fillStyle = `rgb(${bt},${bt},${bt})`;
        bctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      }
    }
    return { map: colorTex(c, 5, 9), bump: linearTex(bc, 5, 9) };
  }

  function makeBrickTextures() {
    const [c, ctx] = makeCanvas(512, 512);
    const [bc, bctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#16110e'; ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#202020'; bctx.fillRect(0, 0, 512, 512);
    const rows = 16, cols = 8, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off + 2, y = r * rh + 2;
        const red = 46 + Math.floor(Math.random() * 34);
        const grn = 23 + Math.floor(Math.random() * 14);
        const blu = 18 + Math.floor(Math.random() * 12);
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(x, y, cw - 4, rh - 4);
        const bt = 140 + Math.floor(Math.random() * 85);
        bctx.fillStyle = `rgb(${bt},${bt},${bt})`;
        bctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      }
    }
    return { map: colorTex(c, 2.5, 4), bump: linearTex(bc, 2.5, 4) };
  }

  function makeAsphaltTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#111419'; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4500; i++) {
      const v = 14 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    ctx.fillStyle = 'rgba(218, 178, 86, 0.25)';
    for (let x = 24; x < 512; x += 128) ctx.fillRect(x, 250, 62, 10);
    return colorTex(c, 6, 2);
  }

  function makeNeonTexture() {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = 'rgba(18, 8, 6, 0.9)'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ff6b35'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 492, 108);
    ctx.shadowColor = '#ff7236'; ctx.shadowBlur = 22;
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd59c';
    ctx.font = 'italic bold 54px Georgia, serif';
    ctx.fillText('THE LANTERN', 256, 66);
    ctx.shadowBlur = 8; ctx.fillStyle = '#ff924f';
    ctx.font = '18px "Courier New", monospace';
    ctx.fillText('BAR · LOUNGE · OPEN LATE', 256, 98);
    return colorTex(c);
  }

  function makeSignTexture(title, sub, bg, fg, border) {
    const [c, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(14, 14, 228, 484);
    ctx.textAlign = 'center'; ctx.fillStyle = fg;
    ctx.shadowColor = fg; ctx.shadowBlur = 16;
    ctx.font = 'bold 46px Georgia, serif';
    title.split('').forEach((ch, idx) => ctx.fillText(ch, 128, 84 + idx * 52));
    ctx.shadowBlur = 6; ctx.font = '18px "Courier New", monospace';
    ctx.fillText(sub, 128, 466);
    return colorTex(c);
  }

  function makeWoodFloorTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#24160e'; ctx.fillRect(0, 0, 512, 512);
    const planks = 8, ph = 512 / planks;
    for (let y = 0; y < planks; y++) {
      for (let x = 0; x < 4; x++) {
        const off = (y % 2) * 64;
        const r = 46 + Math.floor(Math.random() * 20);
        const g = 27 + Math.floor(Math.random() * 14);
        const b = 17 + Math.floor(Math.random() * 8);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect((x * 128 + off) % 512, y * ph + 2, 124, ph - 4);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let gline = 0; gline < 4; gline++) ctx.fillRect((x * 128 + off) % 512, y * ph + 10 + gline * 14, 124, 1.5);
      }
    }
    return colorTex(c, 3, 2);
  }

  function makeWoodPanelTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#2d1a11'; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      const x = i * 64;
      ctx.fillStyle = i % 2 ? '#362015' : '#2f1b12'; ctx.fillRect(x + 3, 20, 58, 472);
      ctx.strokeStyle = '#180c07'; ctx.lineWidth = 4; ctx.strokeRect(x + 8, 36, 48, 440);
      ctx.strokeStyle = 'rgba(255,180,100,0.08)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 11, 39, 42, 434);
    }
    return colorTex(c, 3, 1);
  }

  function makeWallpaperTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#2e0f12'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(190,130,68,0.12)'; ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y + 3); ctx.lineTo(x + 29, y + 16);
        ctx.lineTo(x + 16, y + 29); ctx.lineTo(x + 3, y + 16); ctx.closePath(); ctx.stroke();
      }
    }
    return colorTex(c, 6, 2);
  }

  function makeLedgerPaperTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#e6dac0'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(70,95,120,0.35)'; ctx.lineWidth = 2;
    for (let y = 32; y < 248; y += 22) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(244, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(160,55,48,0.4)'; ctx.beginPath(); ctx.moveTo(64, 10); ctx.lineTo(64, 246); ctx.stroke();
    ctx.fillStyle = '#26201a'; ctx.font = 'bold 16px "Courier New",monospace';
    ['THU  $450  H.R.', 'THU  $450  H.R.', 'THU  $500  H.R.', '1:40 BOOTH 4'].forEach((ln, i) => ctx.fillText(ln, 72, 70 + i * 44));
    ctx.strokeStyle = '#9e261f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(180, 152, 34, 18, -0.08, 0, Math.PI * 2); ctx.stroke();
    return colorTex(c);
  }

  function makeDrumheadTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#dfd1b0'; ctx.fillRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,244,218,0.3)'); g.addColorStop(1, 'rgba(90,62,36,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#2e1a12'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(128, 128, 108, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#5c1814';
    ctx.font = 'bold 28px Georgia,serif'; ctx.fillText('THE LANTERN', 128, 114);
    ctx.font = 'italic 18px Georgia,serif'; ctx.fillStyle = '#2a1d14'; ctx.fillText('Late Night Quartet', 128, 146);
    return colorTex(c);
  }

  function makeJazzPosterTexture(title, sub, accent) {
    const [c, ctx] = makeCanvas(256, 360);
    ctx.fillStyle = '#14110f'; ctx.fillRect(0, 0, 256, 360);
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(14, 14, 228, 332);
    ctx.fillStyle = accent; ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.arc(128, 148, 72, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.fillStyle = '#f0e4cc';
    ctx.font = 'bold 28px Georgia,serif'; ctx.fillText(title, 128, 252);
    ctx.fillStyle = accent; ctx.font = '15px "Courier New",monospace'; ctx.fillText(sub, 128, 290);
    return colorTex(c);
  }

  function makeTinCeilingTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#1a1410'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.strokeStyle = '#382a1e'; ctx.lineWidth = 3; ctx.strokeRect(x + 4, y + 4, 56, 56);
        ctx.strokeStyle = '#291e16'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 12, y + 12, 40, 40);
        ctx.beginPath(); ctx.arc(x + 32, y + 32, 9, 0, Math.PI * 2); ctx.stroke();
      }
    }
    return colorTex(c, 5, 3);
  }

  function makeMarkerTexture(num) {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#d4a648'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#19140c'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 116, 116);
    ctx.fillStyle = '#16120c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 74px "Courier New", monospace';
    ctx.fillText(String(num), 64, 68);
    return colorTex(c);
  }

  /* =====================================================================
     THREE.JS r182 RENDERER, SCENE, LIGHTING & COLLISION
     ===================================================================== */
  const canvas = $('scene-canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    renderer.setClearColor(0x0a0c12, 1);
  } catch (err) {
    $('ov').innerHTML = '<h2>WebGL Unavailable</h2><p>Your browser could not initialize a 3D context: ' + err.message + '</p>';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // soft edges via shadow.radius
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.15;

  const baseBgCol = new THREE.Color(0x06080d);
  const flashBgCol = new THREE.Color(0x3a547d);
  const baseFogCol = new THREE.Color(0x06080d);
  const flashFogCol = new THREE.Color(0x4b6894);

  const scene = new THREE.Scene();
  scene.background = baseBgCol.clone();
  scene.fog = new THREE.FogExp2(0x06080d, baseFogDensity);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 185);
  camera.position.set(0, 4.5, 12);
  camera.lookAt(0, 1.2, 0);


  const riverCity=new THREE.Group(),riverWalls=[],officeWalls=[];
  let updateCity,night;
  const filed=id=>examined.has(id),person4=id=>case4People.find(p=>p.id===id);
  const exhibit4=id=>case4Evidence.find(p=>p.id===id);
  const period=['','The verdict already written','Wrong way','The boats swing','Slack water'];
  function case4Count(){return case4Evidence.filter(c=>filed(c.id)&&c.id!=='tobacco'&&(c.id!=='fund'||filed('tobacco'))).length}
  function resetSable(){
    night={act:1,min:-80,held:false,ended:false,links:{},target:null,modelStart:null,turn:null,flow:0,ui:'',washed:false};
    for(const p of case4People){const [x,z,f]=p.home;p.p=[x,z];p.floor=f}
    const table=exhibit4('table');table.p=[-54,-42];table.floor=1;
    if(!updateCity)updateCity=makeSable();
    playerPos.set(0,0,-22);
    updateCity(0,0);
    camera.position.set(2,4,-28);camera.lookAt(0,1,0);
    $('river-hud').hidden=false;
  }
  function time4(n=night.min){
    const mins=Math.floor(n+1440),h=Math.floor(mins/60)%24;
    return (h%12||12)+':'+String(mins%60).padStart(2,'0')+(h>=12?' PM':' AM')
  }
  function tideAct(act){
    if(act<=night.act)return;
    night.act=act;night.min=[0,-80,0,50,80][act];
    if(act===2){person4('rosa').p=[40,38];addNote('Midnight · Find the drum in the bridge pier. Ask Rosa at Union Hall about the satchel.')}
    if(act===3){night.turn=weatherTime;playThunder(true);addNote('12:50 · The boats swung. Take the drum and book to Bram at the Lock House before 1:40.')}
    if(act===4){person4('sayle').p=[-52,-36];person4('sayle').floor=0;addNote('1:20 · Sayle is downstairs in the Model Room. Vail has arrived.')}
    toast(['','','II   /   Midnight · Wrong way','III   /   The boats swing · Reach Bram','IV   /   Slack water · The Model Room'][act]);
  }
  function current4(){
    if(night.act===1&&deductions.has('against')&&filed('boat'))tideAct(2)
  }
  function tickSable(dt){
    if(mode==='play'&&!panelOpen&&!document.hidden){
      if(night.act===1)night.min=Math.min(-1,night.min+dt/5);
      else if(!night.ended){
        night.min+=dt/5;
        if(night.min>=50&&night.act===2)tideAct(3);
        if(night.min>=68&&!night.washed&&!filed('chalk')){
          night.washed=true;toast('The chalk has gone. Patience keeps a log at Customs Lift.');
        }
        if(night.min>=80&&night.act===3)tideAct(4);
        if(night.min>=100){
          night.ended=true;night.min=100;
          addNote(night.held?'1:40 · Sluice 3 stayed shut.':'1:40 · Bram opened Three. The mission bell is ringing.');
          toast(night.held?'Bram held the wheel.':'The wheel turned. Finish the investigation.');
        }
      }
    }
    if(mode==='talk'&&night.speaker){
      const p=night.speaker,dx=p.p[0]-playerPos.x,dz=p.p[1]-playerPos.z;
      const d=Math.hypot(dx,dz),angle=Math.atan2(dx,dz)-yaw;
      if(d>.48){
        const ease=1-Math.exp(-dt*6);
        yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*ease;
        pitch+=(Math.atan2((p.id==='pip'?1.12:1.54)-EYE,d)-.12-pitch)*ease;
        camera.rotation.set(pitch,yaw+Math.PI,0,'YXZ');placeFlashlight()
      }
    }
    updateCity(weatherTime,dt);
  }
  function case4Goal(){
    if(night.act===1){
      if(!filed('statement'))return 'Read the police statement on Founders’ Bridge.';
      if(!filed('table'))return 'Ask Sayle for the table upstairs at the Conservancy.';
      if(!filed('boat'))return 'Inspect the launch at the west rail of Founders’ Bridge.';
      return 'On the board, link the statement to the tide table.';
    }
    if(!filed('drum'))return 'Take the gauge drum inside the north end of Founders’ Bridge.';
    if(!night.ended&&!night.held){
      if(!flags.has('satchel')&&!filed('book'))return 'Ask Rosa at Union Hall for Maud’s satchel.';
      if(!filed('book'))return 'Collect the oilcloth satchel at the soup market.';
      if(night.act>=3)return 'Show Bram both records at the Lock House before 1:40.';
      if(!filed('order'))return 'Read the Lock House order. Bram returns when the boats swing.';
    }
    if(!deductions.has('early'))return 'Connect the drum to the barge log or Pip’s chalk on the board.';
    if(night.act<4)return night.act===2?'Investigate the banks. P opens the map and the wait option.':'Follow the money at City Hall and Finch’s. P to wait until 1:20.';
    if(!filed('specs'))return 'Confront Sayle downstairs in the Model Room. Bring the drum.';
    if(!flags.has('testimony'))return 'Find the three plates at the Regent. Press Crane about Suite 6.';
    return 'Complete the board, then file your report with F.';
  }
  function loc4(x,z){
    if(level)return 'SAYLE’S OFFICE';
    const room=roomAt(x,z);
    if(room)return room===case4Rooms[1]?'MODEL ROOM':room.name.toUpperCase();
    if(Math.abs(z)<18)return x< -70?'WEIR':x>50?'CUSTOMS LIFT':'FOUNDERS’ BRIDGE';
    const s=case4Sites.find(([n,u,v])=>Math.hypot(x-u,z-v)<9);
    return s?s[0].toUpperCase():z<0?'NORTH BANK':'THE SHALLOWS'
  }
  function status4(){
    const tgt=night.target,dx=tgt?tgt[1]-playerPos.x:0,dz=tgt?tgt[2]-playerPos.z:0;
    const heading=(yaw*180/Math.PI+180+36000)%360;
    const bearing=(Math.atan2(dx,dz)-yaw)*180/Math.PI;
    const line='ACT '+['','I','II','III','IV'][night.act]+'   /   '+time4()+'   ·   '+(night.held?'GATE HELD':night.ended?'GATE OPEN':night.act>=3?Math.ceil(100-night.min)+' MIN TO SLUICE':'EBB')+'   ·   '+['N','NW','W','SW','S','SE','E','NE'][Math.round(heading/45)%8];
    const goal=case4Goal();
    const route=tgt?'<b style="display:inline-block;transform:rotate('+Math.round(-bearing)+'deg)">↑</b> '+tgt[0]+' · '+Math.round(Math.hypot(dx,dz))+' m':'P  /  District map';
    const key=line+goal+route;
    if(night.ui!==key){night.ui=key;$('river-clock').textContent=line;$('river-goal').textContent=goal;$('river-route').innerHTML=route}
  }
  function handle4(item){
    if(item.stairs){
      level=1-level;playerPos.set(-36,level*4.5,-35);yaw=-Math.PI/2;pitch=0;near=null;return;
    }
    if(item.person)return interview4(item);
    if(item.id==='chalk'&&night.washed)return toast('Washed away. Check the barge log at Customs Lift.');
    if(item.id==='book'&&!flags.has('satchel'))return toast('The stallholder looks to Rosa. Ask her at Union Hall.');
    if(item.id==='specs'&&!filed('specs'))return toast('The glass cover is locked. Bring Sayle the drum in Act IV.');
    if(item.id==='row')flags.add('row');
    if(item.id==='bags')flags.add('split');
    if(item.id==='boat')item.t=night.act<3?'Her bow points west into the current. Foam runs east to Dockland. The boom that caught Maud is upriver.':'The bow has swung east. The flood carries everything west to the boom.';
    openEvidence(item);
  }
  function interview4(p){
    mode='talk';near=null;
    $('prompt').style.display='none';
    night.speaker=p;
    const box=$('box');box.style.display='block';
    const leave=()=>{closeDialogue();checkProximity()};
    const show=(words,...choices)=>{
      box.innerHTML='<div class="dlg-head"><span>'+p.name+'</span><small>'+time4()+'</small></div><p>'+words+'</p>';
      for(const [label,action] of [...choices,['Leave',leave]]){
        const b=document.createElement('button');b.textContent=label;b.onclick=action;box.appendChild(b);
      }
    };
    const say=(words,note)=>{if(note)addNote(note);witnessTrust[p.id]=Math.min(100,witnessTrust[p.id]+8);show(words)};
    const give=id=>{leave();openEvidence(exhibit4(id))};
    switch(p.id){
      case 'rosa':
        show(night.act===1?'“I wouldn’t have come for you if I had another name. Maud read this river nineteen years. They closed her file by noon. Read what they say Frankie saw. Then ask her old teacher which way the water ran.”':'“I called her a company woman. She left her bag with me anyway. You know what the police do with paper round here?”',
          ['What happened at the hall?',()=>say('“Half nine. I said she’d go under with the rest of us. I meant us. She used to live at Number Nine.”','Rosa · Monday, 9:30. Maud left her bag after the quarrel.')],
          ['I’ll copy the gauge book myself.',()=>{if(night.act<2)return show('“Show me you’ve got a reason to open the case. I’ll be at Union Hall after midnight.”');
            flags.add('satchel');say('“Under the soup counter. Oilcloth. Keep the pages dry, detective.”','Rosa · Satchel released at the soup market.')}]);break;
      case 'sayle':
        if(night.act<4)show(filed('second')?'He reads the second page. Tears gather under his glasses. “I taught that girl to write down exactly what she saw.”':'“Nineteen years here. She could read the Sable by the sound of it against the steps. How may I help?”',
          ['May I have the printed tide table?',()=>give('table')],
          ['When does the river turn?',()=>say('“One forty. I calculated it myself. That is when it turns.”')]);
        else show(flags.has('broken')?'“She was right about the hour.”':'“Watch the little houses. One forty. A foot of water at most. Enough to move them before the flood that kills them in their sleep.”',
          ['Accuse him of murder.',()=>say('“I heard you perfectly well. Look at the scale.”')],
          ['Lay the gauge drum beside his table.',()=>{
            if(!filed('drum'))return show('You have no drum to show him. It is in the bridge pier.');
            flags.add('broken');night.modelStart=weatherTime;
            say('He follows the ink uphill with a trembling finger. “Twelve fifty-eight. I put her on the stair at ten past. I thought she would go out to sea.” He reaches under the little bridge. “She was right about the hour.”','Sayle · He put Maud into the Sable at 1:10. The flood returned her.');
            // Secure the exhibit even if the conversation closes before the inspection.
            const c=exhibit4('specs');examined.add(c.id);addNote(c.note);c.marker.visible=true;updateStats();
            const b=document.createElement('button');b.textContent='Examine the spectacles';b.onclick=()=>give('specs');box.appendChild(b);
          }]);break;
      case 'bram':
        show(night.held?'“The wheel stays where it is.”':night.ended?'“It was signed. I did what it said.”':'His eyes move from the clock to the water. “I saw nothing. Didn’t hear anything either.”',
          ['Show him the drum and Maud’s gauge book.',()=>{
            if(night.held)return show('“You have my word.”');
            if(night.ended)return show('“Too late. The head of water’s against us.”');
            if(!filed('drum')||!filed('book'))return show('“I need her warning and the instrument’s reading together. Bring me the gauge book and the drum.”');
            night.held=true;say('He slips the key off the shaft and puts it in his boot. “I’ll tell them the wheel seized. Get along now.”','Bram · Sluice 3 secured before 1:40.');
          }]);break;
      case 'crane':
        show('“Yes, I quarrelled with her. Half of Assize Square heard. What of it?”',
          ['When was the row?',()=>{flags.add('row');say('“A week ago. She broke my umbrella.”','Crane · Public row confirmed. One week old.')}],
          ['Who had the third plate in Suite 6?',()=>{
            if(!filed('plates')&&!flags.has('dinner'))return show('“Three? Where’s your proof?” Try the service docket at the rear of the dining room.');
            flags.add('testimony');say('“Mine. Don’t put the land option in the paper. Sayle called at a quarter past midnight. Vail listened, then said three words. Use the river. I’ll swear to it.”','Crane’s sworn testimony · Vail told Sayle, “Use the river.”');
          }]);break;
      case 'pip':show('“Matches? I don’t sell to hats.”',
        ['Take off your hat and point to the lantern.',()=>say('“The Reader taught me the lines. At ten past one I saw lights on the Conservancy stair. Two lamps coming down and one going back.”','Pip · Lamps on the river stair at 1:10.')]);break;
      case 'cass':show('Carbon stains the ends of her fingers. “Tomorrow’s paper is already on the rollers.”',
        ['Why did the story die?',()=>say('“Ten twenty she came in. Editor said unproven. I needed the job, so I let it go. Old habits, though. I typed it again.”','Cass · The Ledger had Maud’s warning at 10:20.')]);break;
      case 'vail':show('“You see a dozen wet houses. I see a riverfront. The polls open at seven.”',
        ['Who paid for the model?',()=>say('“The Benevolent Fund. Our ledger is public. I wish the same could be said of your witnesses.”')]);break;
      case 'nell4':say(filed('fund')?'“The model? That’s what those envelopes paid for? I told myself it was only paper.”':'“I grew up here. Every Thursday I passed an envelope over the bar. Try the fund at City Hall. Then ask who paid for the gold bands at Finch’s.”','Nell · Compare the fund deposits and the tobacco book.');break;
      case 'frank4':say('“I said she was walking. I never said climbed. Yellow coat, going north. Eleven ten. I’d know Maud’s walk in a blackout.”','Frankie · Maud crossed alive, heading north at 11:10.');break;
      case 'dermot4':flags.add('dinner');say('“Three plates to Suite 6, and the Commissioner can’t abide cherry. You’ll find Crane by the tables.”','Dermot · Three plates in Suite 6. Press Crane.');break;
    }
  }
  function need4(id){
    if(id==='accident')return '';
    if(id==='blame')return flags.has('row')?'':'Evidence of the public row';
    const missing=CASE_004.deductions.slice(1,id==='both'?7:4).filter(d=>!deductions.has(d.id)).map(d=>d.title);
    if(id==='both'&&!flags.has('testimony'))missing.push('Crane’s testimony');
    return missing.join(' · ');
  }
  function closeFile4(dec){
    const result=night.held?'At dawn the Shallows stands ankle deep. Pip draws the morning line.':'At 1:40 Bram opens Three. By dawn the river reaches the upper sills. At St. Brigid’s two names go unanswered.';
    return '<b>'+dec.t+'</b><p>'+dec.r()+'</p><b>Sluice 3 · '+(night.held?'Held':'Opened')+'</b><p>'+result+'</p>';
  }
  function closeMap4(){
    $('plan').classList.remove('open');mode='play';lockPointer();
  }
  function map4(){
    mode='map';$('plan').classList.add('open');
    const el=$('plan-canvas'),c=el.getContext('2d'),W=el.width,H=el.height;
    const X=x=>560+x*4.35,Z=z=>340+z*3.82;
    c.fillStyle='#e0d4b7';c.fillRect(0,0,W,H);
    const rect=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(X(x-w/2),Z(z-d/2),w*4.35,d*3.82)};
    for(let x=-120;x<=120;x+=10)rect(x,0,.2,160,'#cfc4aa');
    for(let z=-80;z<=80;z+=10)rect(0,z,240,.2,'#cfc4aa');
    rect(0,0,263,35,'#27535d');
    for(const [x,w] of [[-105,6],[0,12],[76,10],[114,5]])rect(x,0,w,37,x===114?'#192e34':'#ad936a');
    for(const r of case4Rooms)rect(r.x,r.z,r.w,r.d,r.z<0?'#b5ad94':'#c8a68b');
    const write=(s,x,y,color,font)=>{c.textBaseline='middle';c.textAlign='center';c.fillStyle=color;c.font=font;c.fillText(s,x,y)};
    const title='bold 15px Georgia';
    write('NORTH BANK',278,56,'#31414a','bold 23px Georgia');write('THE SHALLOWS',810,624,'#803b2b','bold 23px Georgia');
    write('N  ↑',1053,42,'#273c42','bold 23px Georgia');
    write(night.act<3?'RIVER SABLE     EBB    →':'←    FLOOD     RIVER SABLE',311,316,'#f2e3be','bold 19px Georgia');
    write('240 m   ×   160 m',125,626,'#38474a','15px Courier New');
    c.strokeStyle='#86764e';c.lineWidth=1.5;c.strokeRect(13,13,W-26,H-26);c.strokeRect(18,18,W-36,H-36);
    for(let j=0;j<4;j++){rect(-110+j*8,69,8,1.5,j%2?'#f8eac6':'#192e34')}
    const labels=[];
    case4Sites.forEach((a,i)=>{
      const [name,x,z]=a,r=case4Rooms[i];
      let u=X(x),v=Z(r?r.z:z);
      if(i===0)u-=12;
      if(i===2)v-=6;
      if(i===3)v+=23;
      if(i===7){u-=30;v-=15}
      if(i===8){u+=2;v+=18}
      if(i===9)v+=30;
      if(i===10)v+=16;
      if(i===18)v-=2;
      if(i===19)v-=14;
      if(i===6){u+=77;v-=4}
      if(i===13)v+=21;
      if(i===14)u+=6;
      if(i===17){u-=22;v-=23}
      if(i===19){u-=9;v-=3}
      c.font=title;const w=c.measureText(name).width+18;
      const selected=night.target===a;
      c.fillStyle=selected?'#94372c':'#122d35';c.fillRect(u-w/2,v-15,w,30);
      write(name,u,v+1,selected?'#fff5bb':'#fcf3d7',title);
      labels.push({a,u,v,w});
    });
    for(const p of case4People)if(available4(p)){
      const x=X(p.p[0]),y=Z(p.p[1]);
      const under=labels.find(l=>Math.abs(l.u-x)<l.w/2+6&&Math.abs(l.v-y)<22);
      c.beginPath();c.arc(x,under?under.v-20:y,5.3,0,Math.PI*2);c.fillStyle='#278672';c.fill();c.strokeStyle='#f8eac6';c.lineWidth=1.5;c.stroke();
    }
    c.save();c.translate(X(playerPos.x),Z(playerPos.z));c.rotate(Math.PI-yaw);c.beginPath();c.moveTo(0,-15);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath();c.fillStyle='#c9432a';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.restore();
    $('map-status').textContent=time4()+'   /   '+period[night.act]+'   •   '+case4Goal()+'   Red arrow = you. Green dots = witnesses.';
    el.onclick=e=>{
      const b=el.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
      const hit=labels.find(l=>Math.abs(l.u-x)<=l.w/2+2&&Math.abs(l.v-y)<19);
      if(hit){night.target=night.target===hit.a?null:hit.a;closeMap4()}
    };
    const btn=$('wait4');
    btn.hidden=night.act===1||night.act===4;
    btn.textContent=night.act===2?'Wait until 12:50 AM':'Wait until 1:20 AM';
    btn.onclick=()=>{
      if(night.act===2||night.act===3){
        if(night.act===3&&!night.held&&btn.textContent.indexOf('Confirm')<0){btn.textContent='Confirm wait · Bram still needs proof';return}
        tideAct(night.act+1);closeMap4()
      }
    };
  }
  $('plan-close').onclick=closeMap4;
  $('btn-plan').onclick=()=>{if(mode==='play'&&sable())map4()};
  const colliders = [];
  function addCollider(x1, x2, z1, z2) {
    colliders.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) });
  }
  let level = 0;
  const upper = [];
  function resolveCollision(x, z, r = 0.4) {
    if(docks()&&level)return [Math.max(-19.57,Math.min(-4.43,x)),Math.max(6.17,Math.min(7.83,z))];
    let px = sable()?Math.max(-120+r,Math.min(120-r,x)):docks()?Math.max(-50+r,Math.min(50-r,x)):Math.max(-34, Math.min(34, x));
    let pz = sable()?Math.max(-80+r,Math.min(80-r,z)):docks()?Math.max(-38+r,Math.min(40-r,z)):Math.max(-29, Math.min(38, z));
    for (let pass = 0; pass < 2; pass++) {
      for (const b of (sable()?(level?officeWalls:riverWalls):docks()?quay:level ? upper : colliders)) {
        const cx = Math.max(b.x1, Math.min(px, b.x2));
        const cz = Math.max(b.z1, Math.min(pz, b.z2));
        const dx = px - cx, dz = pz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          const d = Math.sqrt(d2);
          if (d > 0.0001) {
            const push = r - d;
            px += (dx / d) * push;
            pz += (dz / d) * push;
          } else {
            px = (Math.abs(px - b.x1) < Math.abs(px - b.x2)) ? b.x1 - r : b.x2 + r;
          }
        }
      }
    }
    return [px, pz];
  }

  // Lighting setup (scaled for r182 physical units)
  // Fallback lighting so the scene is never pure black
  scene.add(new THREE.AmbientLight(0x666688, 0.6));
  scene.add(new THREE.HemisphereLight(0x445566, 0x221100, 0.4));

  const lightningHemi = new THREE.HemisphereLight(0x3a4a68, 0x101319, 0.62 * PI_LIGHT * 0.85);
  scene.add(lightningHemi);

  const moonLight = new THREE.DirectionalLight(0x7c97c2, 0.48 * PI_LIGHT * 0.85);
  moonLight.position.set(-14, 24, 18);
  scene.add(moonLight);

  const lightningLight = new THREE.DirectionalLight(0xc2dcff, 0);
  lightningLight.position.set(-16, 38, -14);
  lightningLight.castShadow = true;
  lightningLight.shadow.mapSize.set(2048, 2048);
  lightningLight.shadow.camera.left = -44;
  lightningLight.shadow.camera.right = 44;
  lightningLight.shadow.camera.top = 44;
  lightningLight.shadow.camera.bottom = -44;
  lightningLight.shadow.bias = -0.0005;
  lightningLight.shadow.normalBias = 0.05;
  lightningLight.shadow.radius = 3;
  lightningLight.shadow.autoUpdate = false;
  lightningLight.shadow.needsUpdate = true;
  scene.add(lightningLight);
  scene.add(lightningLight.target);

  const lightningRim = new THREE.DirectionalLight(0x9bc0ff, 0);
  lightningRim.position.set(22, 18, 22);
  scene.add(lightningRim);

  // Storm Cloud Glow Plane overhead
  const cloudUniforms = { uTime: { value: 0 }, uFlash: { value: 0 } };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime, uFlash;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y);
      }
      void main(){
        vec2 uv = vUv * 4.5 + vec2(uTime * 0.03, uTime * 0.015);
        float n = noise(uv) * 0.6 + noise(uv * 2.2) * 0.4;
        vec3 base = vec3(0.03, 0.045, 0.08);
        vec3 lit = vec3(0.58, 0.72, 0.96);
        float a = smoothstep(0.25, 0.85, n) * (0.28 + uFlash * 0.65);
        gl_FragColor = vec4(mix(base, lit, uFlash * n * 1.4), a);
        #include <colorspace_fragment>
      }
    `
  });
  const cloudPlane = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), cloudMat);
  cloudPlane.rotation.x = Math.PI / 2;
  cloudPlane.position.y = 44;
  scene.add(cloudPlane);

  // Forked 3D Sky Lightning Bolt
  const boltGroup = new THREE.Group();
  boltGroup.visible = false;
  scene.add(boltGroup);
  function rebuildBolt(xCenter, zPos) {
    while (boltGroup.children.length) {
      const ch = boltGroup.children.pop();
      ch.geometry.dispose();
    }
    const pts = [];
    let cx = xCenter, cy = 46, cz = zPos;
    pts.push(new THREE.Vector3(cx, cy, cz));
    for (let i = 0; i < 9; i++) {
      cx += (Math.random() - 0.5) * 4.2;
      cy -= 3.8 + Math.random() * 1.8;
      cz += (Math.random() - 0.5) * 2.2;
      pts.push(new THREE.Vector3(cx, cy, cz));
    }
    const mat = new THREE.LineBasicMaterial({ color: 0xe6f2ff });
    boltGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    const forkStart = pts[3].clone();
    const fPts = [forkStart, forkStart.clone().add(new THREE.Vector3(3.4, -4.5, 0.8)), forkStart.clone().add(new THREE.Vector3(6.2, -9.2, 1.5))];
    boltGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(fPts), mat));
  }

  // Shared materials
  const cobbleTex = makeCobbleTextures();
  const brickTex = makeBrickTextures();
  const groundMat = new THREE.MeshStandardMaterial({ map: cobbleTex.map, bumpMap: cobbleTex.bump, bumpScale: 0.08, roughness: 0.28, metalness: 0.26 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: makeAsphaltTexture(), roughness: 0.34, metalness: 0.24 });
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex.map, bumpMap: brickTex.bump, bumpScale: 0.14, roughness: 0.84, metalness: 0.05 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.72, metalness: 0.14 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.42, metalness: 0.82 });

  function addBox(w, h, d, mat, x, y, z, shadow = true, collide = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
    if (h >= 1.0 && y - h / 2 < 6 && (w > 0.28 || d > 0.28) && !mat.isMeshBasicMaterial) {
      shadowWalls.push(m);
      m.castShadow = true;
    }
    if (collide) addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    return m;
  }

  // Ground planes
  const alleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 26), groundMat);
  alleyFloor.rotation.x = -Math.PI / 2;
  alleyFloor.receiveShadow = true;
  scene.add(alleyFloor);
  receiveOn(alleyFloor, 'Cobbles', 'street');

  const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(92, 22), asphaltMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, -0.01, -22.5);
  northRoad.receiveShadow = true;
  scene.add(northRoad);
  receiveOn(northRoad, 'North road', 'street');

  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(92, 22), asphaltMat);
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, -0.01, 22.5);
  southRoad.receiveShadow = true;
  scene.add(southRoad);
  receiveOn(southRoad, 'South road', 'street');

  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0x07090d, roughness: 0.6 }));
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.04;
  scene.add(farGround);
  receiveOn(farGround, 'Street', 'street');

  // Avenue lamps
  function addAvenueLamp(x, z, addLight = false) {
    const baseProfile = [
      new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.26, 0.0),
      new THREE.Vector2(0.24, 0.16), new THREE.Vector2(0.17, 0.32),
      new THREE.Vector2(0.19, 0.44), new THREE.Vector2(0.14, 0.65),
      new THREE.Vector2(0.12, 1.15), new THREE.Vector2(0.075, 1.35)
    ];
    const base = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 20), ironMat);
    base.position.set(x, 0, z); scene.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 4.95, 18), ironMat);
    pole.position.set(x, 3.7, z); scene.add(pole);
    const dir = x > 0 ? -1 : 1;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 5.75, z),
      new THREE.Vector3(x + dir * 0.25, 6.22, z),
      new THREE.Vector3(x + dir * 0.68, 6.28, z),
      new THREE.Vector3(x + dir * 0.82, 6.08, z)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 22, 0.04, 12, false), ironMat));
    const bulbX = x + dir * 0.82;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 16), new THREE.MeshBasicMaterial({ color: 0xffd28f }));
    bulb.position.set(bulbX, 5.88, z); scene.add(bulb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.26, 12), ironMat);
    cap.position.set(bulbX, 6.18, z); scene.add(cap);
    bulb.material.color.multiplyScalar(3.4);
    if (addLight) {
      const pt = new THREE.PointLight(0xffa94d, 2.6 * PI_LIGHT, 34, 1.35);
      pt.position.copy(bulb.position); scene.add(pt); streetLamps.push(pt);
    }
  }

  // Batched Building Windows (ready for @three.ez/instanced-mesh InstancedMesh2 upgrade)
  const litWinList = [];
  const darkWinList = [];
  const tmpEuler = new THREE.Euler();
  function populateWindows(cx, cz, w, h, d, face, density = 0.32, startY = 3.4) {
    const span = (face === 'x+' || face === 'x-') ? d : w;
    const cols = Math.max(1, Math.floor((span - 1.4) / 2.2));
    for (let wy = startY; wy < h - 1.8; wy += 3.3) {
      for (let i = 0; i < cols; i++) {
        const lit = Math.random() < density;
        const offset = -((cols - 1) * 2.1) / 2 + i * 2.1;
        const pos = new THREE.Vector3();
        let ry = 0;
        if (face === 'x+') { pos.set(cx + w / 2 + 0.03, wy, cz + offset); ry = Math.PI / 2; }
        else if (face === 'x-') { pos.set(cx - w / 2 - 0.03, wy, cz + offset); ry = -Math.PI / 2; }
        else if (face === 'z+') { pos.set(cx + offset, wy, cz + d / 2 + 0.03); }
        else { pos.set(cx + offset, wy, cz - d / 2 - 0.03); ry = Math.PI; }
        const quat = new THREE.Quaternion().setFromEuler(tmpEuler.set(0, ry, 0));
        if (lit) litWinList.push({ pos, quat, color: Math.random() < 0.72 ? 0xffb866 : 0xa5c0e8 });
        else darkWinList.push({ pos, quat, color: 0x101824 });
      }
    }
  }

  // Core Harrow Lane Canyon
  for (const s of [-1, 1]) {
    for (const z of [-8, -1, 6]) {
      const h = 19 + Math.abs(Math.sin(z * 0.7 + s)) * 8;
      if (s === 1 && z === -1) {
        addBox(7.2, h - 4.2, 7.05, wallMat, 11.2, 4.2 + (h - 4.2) / 2, z, true, false);
        addBox(7.6, 0.55, 7.25, stoneMat, 11.0, h + 0.18, z, false);
        populateWindows(11.2, z, 7.2, h, 7.05, 'x-', 0.36, 5.8);
      } else {
        addBox(7.2, h, 7.05, wallMat, s * 11.2, h / 2, z, true, true);
        addBox(7.6, 0.55, 7.25, stoneMat, s * 11.0, h + 0.18, z, false);
        populateWindows(s * 11.2, z, 7.2, h, 7.05, s === 1 ? 'x-' : 'x+', 0.36);
      }
      if (z === -8 || z === 6) {
        for (const fy of [5.4, 9.0, 12.6]) {
          addBox(1.1, 0.08, 3.6, ironMat, s * 7.05, fy, z, false);
          addBox(0.06, 0.85, 3.6, ironMat, s * 6.52, fy + 0.45, z, false);
          const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.0, 0.08), ironMat);
          ladder.position.set(s * 6.65, fy + 1.8, z + 1.1);
          ladder.rotation.x = 0.32;
          scene.add(ladder);
        }
      }
    }
  }

  for (const s of [-1, 1]) {
    [18.8, 26.8, 34.8].forEach((bx, i) => {
      const h1 = 16 + ((i * 5 + (s > 0 ? 3 : 1)) % 11);
      if (s === 1 && i === 0) {
        addBox(4.5, h1, 18.0, wallMat, 20.45, h1 / 2, -1.0, false, true);
        addBox(4.9, 0.5, 18.4, stoneMat, 20.45, h1 + 0.15, -1.0, false);
        populateWindows(20.45, -1.0, 4.5, h1, 18.0, 'z-', 0.28);
        populateWindows(20.45, -1.0, 4.5, h1, 18.0, 'z+', 0.28);
      } else {
        addBox(7.8, h1, 18.0, wallMat, s * bx, h1 / 2, -1.0, false, true);
        addBox(8.2, 0.5, 18.4, stoneMat, s * bx, h1 + 0.15, -1.0, false);
        populateWindows(s * bx, -1.0, 7.8, h1, 18.0, 'z-', 0.28);
        populateWindows(s * bx, -1.0, 7.8, h1, 18.0, 'z+', 0.28);
      }
    });
    for (const bx of [8, 20, 32]) {
      const nh = 20 + Math.abs(Math.sin(bx + s)) * 12;
      addBox(11.4, nh, 10, wallMat, s * bx, nh / 2, -37.5, false, true);
      populateWindows(s * bx, -37.5, 11.4, nh, 10, 'z+', 0.30);
    }
    for (const bx of [10, 22, 34]) {
      const sh = 18 + Math.abs(Math.cos(bx + s)) * 10;
      if (s === 1 && bx === 10) {
        addBox(11.2, sh - 3.7, 10, wallMat, 10, 3.7 + (sh - 3.7) / 2, 36.5, false, false);
        addBox(0.6, 3.7, 10, wallMat, 4.7, 1.85, 36.5, false, true);
        addBox(2.6, 3.7, 10, wallMat, 14.3, 1.85, 36.5, false, true);
        addBox(8, 3.7, 3, wallMat, 9, 1.85, 40, false, true);
        populateWindows(10, 36.5, 11.2, sh, 10, 'z-', 0.28, 5.2);
      } else {
        addBox(11.2, sh, 10, wallMat, s * bx, sh / 2, 36.5, false, true);
        populateWindows(s * bx, 36.5, 11.2, sh, 10, 'z-', 0.28);
      }
    }
  }

  // Batch windows with Three.js' built-in instancing.
  let winGroup = new THREE.Group();
  scene.add(winGroup);
  const winGeo = new THREE.PlaneGeometry(0.95, 1.45);
  const litWinMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const darkWinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0.85 });
  function buildWindowBatches() {
    while (winGroup.children.length) winGroup.remove(winGroup.children.pop());
    const makeBatch = (list, mat) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(winGeo, mat, list.length);
      const m4 = new THREE.Matrix4(), s1 = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
      list.forEach((w, i) => {
        m4.compose(w.pos, w.quat, s1);
        im.setMatrixAt(i, m4);
        im.setColorAt(i, col.setHex(w.color));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      winGroup.add(im);
    };
    makeBatch(litWinList, litWinMat);
    makeBatch(darkWinList, darkWinMat);
  }
  buildWindowBatches();

  // Towering Distant Skyline + Pulsing Red Aviation Beacons
  const beaconMeshes = [];
  [[-38, -56, 18, 52], [-18, -60, 16, 66], [4, -58, 20, 58], [26, -54, 18, 48], [44, -48, 16, 42], [-28, 54, 22, 46], [12, 56, 20, 54]].forEach(([sx, sz, sw, sh]) => {
    addBox(sw, sh, 14, new THREE.MeshStandardMaterial({ color: 0x0b0e15, roughness: 0.78 }), sx, sh / 2, sz, false);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff2c24 }));
    beacon.position.set(sx, sh + 1.2, sz);
    scene.add(beacon);
    beaconMeshes.push(beacon);
  });

  for (const s of [-1, 1]) {
    addBox(0.48, 3.6, 0.48, stoneMat, s * 6.8, 1.8, -11.9, true, true);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.9, 0.08), ironMat);
    leaf.position.set(s * 5.2, 1.5, -12.6);
    leaf.rotation.y = s * 0.65;
    scene.add(leaf);
  }
  addBox(14.0, 0.24, 0.24, ironMat, 0, 3.65, -11.9, false);

  addAvenueLamp(-14, -14.2, true);
  addAvenueLamp(12, -14.2, true);
  addAvenueLamp(-16, 14.2, true);
  addAvenueLamp(14, 14.2, true);

  // Red Telephone Booth
  const phoneG = new THREE.Group();
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.1), new THREE.MeshStandardMaterial({ color: 0x7a1618, roughness: 0.42, metalness: 0.3 }));
  phoneBody.position.set(0, 1.2, 0); phoneG.add(phoneBody);
  const phoneGlass = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.3, 0.8), new THREE.MeshBasicMaterial({ color: 0xffcf82, transparent: true, opacity: 0.38 }));
  phoneGlass.position.set(0, 1.4, 0); phoneG.add(phoneGlass);
  const pLight = new THREE.PointLight(0xffb45c, 1.3 * PI_LIGHT, 9, 1.6); pLight.position.set(0, 2.0, 0); phoneG.add(pLight);
  phoneG.position.set(-10.5, 0, -14.2); scene.add(phoneG);
  addCollider(-11.1, -9.9, -14.8, -13.6);

  const hotelSign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 5.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('HOTEL', 'REX', '#120a14', '#6bc6ff', '#2a7fd9') }));
  hotelSign.position.set(-14.6, 8.2, -31.8); scene.add(hotelSign);
  const dinerSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.4), new THREE.MeshBasicMaterial({ map: makeSignTexture('PIELAND', '24 HRS', '#190a09', '#ff7b52', '#ff4726') }));
  dinerSign.position.set(13.8, 6.8, 31.38); dinerSign.rotation.y = Math.PI; scene.add(dinerSign);

  // Elevated Railway Viaduct + Night Train
  addBox(96, 0.85, 4.8, ironMat, 0, 7.2, 21.5, false);
  for (let gx = -32; gx <= 32; gx += 16) {
    addBox(0.95, 7.2, 0.95, ironMat, gx, 3.6, 19.6, false, true);
    addBox(0.95, 7.2, 0.95, ironMat, gx, 3.6, 23.4, false, true);
  }
  const trainGroup = new THREE.Group();
  for (let c = 0; c < 4; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.0, 2.9), new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.4, metalness: 0.65 }));
    car.position.x = -c * 11.4; trainGroup.add(car);
    for (let wx = -4.0; wx <= 4.0; wx += 1.6) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.95), new THREE.MeshBasicMaterial({ color: 0xffd088 }));
      win.position.set(-c * 11.4 + wx, 0.35, -1.48); win.rotation.y = Math.PI; trainGroup.add(win);
      const south = win.clone(); south.position.z = 1.48; south.rotation.y = 0; trainGroup.add(south);
    }
  }
  const trainHead = new THREE.PointLight(0xffefc2, 1.2 * PI_LIGHT, 20, 1.2);
  trainHead.position.set(6.4, 0.4, 0); trainGroup.add(trainHead);
  trainGroup.position.set(-90, 9.2, 21.5); scene.add(trainGroup);
  let trainTimer = 14, trainActive = false;

  // Lattice girders (they cut the train light into moving slats)
  const lattice = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.85, 0.14), ironMat, 160), slat = new THREE.Object3D();
  for (let i = 0; i < 160; i++) { slat.position.set(-47.4 + (i % 80) * 1.2, 6.38, i < 80 ? 19.15 : 23.85); slat.updateMatrix(); lattice.setMatrixAt(i, slat.matrix); }
  scene.add(lattice);
  for (const z of [19.15, 23.85]) addBox(96, 0.14, 0.16, ironMat, 0, 5.9, z, false);
  scene.children.forEach(o => { if (o.material === ironMat) o.castShadow = true; });

  const trainSpot = (color, power, dist, angle, from, to) => {
    const l = new THREE.SpotLight(color, 0, dist, angle, 0.35, 1);
    l.position.set(...from); l.target.position.set(...to); l.userData.power = power * PI_LIGHT;
    l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.04; l.shadow.radius = 3;
    l.shadow.autoUpdate = false; l.shadow.needsUpdate = true;
    trainGroup.add(l, l.target); return l;
  };
  const trainLights = [
    trainSpot(0xfff1cc, 10, 48, 0.55, [6.6, 3.8, -4.5], [14, -9.2, 9.5]), // headlamp: south onto the Diner and Rex
    trainSpot(0xffa94a, 8, 34, 0.9, [-8, -2.8, 2.4], [-5, -9.2, -9])      // carriage glow: north to the lane mouth
  ];

  function updateTrain(dt) {
    const x = trainGroup.position.x, edge = Math.max(0, Math.min(1, (45 - Math.abs(x)) / 8));
    for (const l of trainLights) { l.intensity = l.userData.power * edge; l.shadow.autoUpdate = edge > 0; }
  }

  // Pieland Diner
  function inPie(x, z) { return x > 5 && x < 13 && z > 31.5 && z < 38.5; }
  const dinerFirst = scene.children.length, dinerCol = colliders.length;
  const pieRed = new THREE.MeshStandardMaterial({ color: 0x8c2a24, roughness: 0.4, metalness: 0.3 });
  const pieCream = new THREE.MeshStandardMaterial({ color: 0xcdbf9f, roughness: 0.7 });
  const dineCut = new THREE.MeshStandardMaterial({ color: 0x6a2e28, roughness: 0.7, transparent: true });
  addBox(3.3, 3.6, 0.2, dineCut, 6.65, 1.8, 23.8, false);
  addBox(3.3, 3.6, 0.2, dineCut, 11.35, 1.8, 23.8, false);
  addBox(1.4, 1.0, 0.2, dineCut, 9, 3.1, 23.8, false);
  addBox(8, 3.6, 0.2, dineCut, 9, 1.8, 30.8, false);
  addBox(8.2, 0.15, 7.2, dineCut, 9, 3.65, 27.3, false);
  addBox(0.2, 3.6, 7, pieCream, 5, 1.8, 27.3);
  addBox(0.2, 3.6, 7, pieCream, 13, 1.8, 27.3);
  addCollider(5, 8.3, 23.7, 23.9);
  addCollider(9.7, 13, 23.7, 23.9);
  addCollider(4.9, 5.1, 23.8, 30.8);
  const [chk, chkCtx] = makeCanvas(256, 256);
  for (let i = 0; i < 64; i++) {
    chkCtx.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#d8cfba' : '#5a1c1a';
    chkCtx.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32);
  }
  const pieFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), new THREE.MeshStandardMaterial({ map: colorTex(chk), roughness: 0.35 }));
  pieFloor.rotation.x = -Math.PI / 2; pieFloor.position.set(9, 0.025, 27.3); scene.add(pieFloor);
  receiveOn(pieFloor, 'Pieland tiles', 'pie');
  addBox(0.6, 1.1, 5.6, pieRed, 11.5, 0.55, 27.6);
  addBox(0.8, 0.08, 5.8, ironMat, 11.5, 1.14, 27.6);
  addCollider(11.2, 13, 24.7, 30.8);
  for (const sz of [25.4, 28.6, 29.8]) {
    addBox(0.1, 0.7, 0.1, ironMat, 10.75, 0.35, sz);
    addBox(0.42, 0.12, 0.42, pieRed, 10.75, 0.76, sz);
  }
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.09, 24), new THREE.MeshStandardMaterial({ color: 0xc08a45, roughness: 0.6 }));
  pie.position.set(11.45, 1.23, 26.2); scene.add(pie);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xddeeff, roughness: 0.05, transparent: true, opacity: 0.25 }));
  dome.position.set(11.45, 1.18, 26.2); scene.add(dome);
  for (const bz of [25.6, 28.6]) {
    for (const s of [-1, 1]) addBox(1.3, 1.2, 0.2, pieRed, 5.85, 0.6, bz + s * 0.85);
    addBox(1.1, 0.07, 0.8, pieCream, 5.85, 0.76, bz);
    addCollider(5, 6.55, bz - 0.95, bz + 0.95);
  }
  const [pieCanvas, pieCtx] = makeCanvas(512, 128);
  pieCtx.fillStyle = '#190a09'; pieCtx.fillRect(0, 0, 512, 128);
  pieCtx.fillStyle = '#ffd59c'; pieCtx.textAlign = 'center';
  pieCtx.font = 'italic bold 84px Georgia, serif'; pieCtx.fillText('Pieland', 256, 92);
  const pieSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: colorTex(pieCanvas) }));
  pieSign.position.set(9, 3.1, 23.68); pieSign.rotation.y = Math.PI; scene.add(pieSign);
  const pieLight = new THREE.PointLight(0xffd7a0, 1.8 * PI_LIGHT, 10, 1.4);
  pieLight.position.set(9, 3.1, 27.3); scene.add(pieLight);
  const pieGlass = new THREE.MeshBasicMaterial({ color: 0xffc77a, transparent: true, opacity: 0.35 });
  for (const wx of [6.6, 11.4]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), pieGlass);
    win.position.set(wx, 1.8, 23.68); win.rotation.y = Math.PI; scene.add(win);
  }
  scene.children.slice(dinerFirst).forEach(o => { o.position.z += 7.7; });
  colliders.slice(dinerCol).forEach(c => { c.z1 += 7.7; c.z2 += 7.7; });
  addCollider(-40, 5, 31.5, 32); addCollider(13, 40, 31.5, 32);
  const southWalkway = addBox(92, 0.05, 3, stoneMat, 0, 0, 30);
  receiveOn(southWalkway, 'Pavement', 'street');

  // Alley Props
  addBox(1.5, 1.25, 2.4, new THREE.MeshStandardMaterial({ color: 0x1d2922, roughness: 0.65, metalness: 0.4 }), -6.45, 0.625, -0.4, true, true);
  addBox(0.18, 2.6, 1.35, new THREE.MeshStandardMaterial({ color: 0x3b1a16, roughness: 0.8 }), -7.52, 1.3, -4.3, false);
  const looseBrick = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.16, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x5c2c22, roughness: 0.9, emissive: 0x221006 })
  );
  looseBrick.position.set(-7.42, 0.78, -3.55); scene.add(looseBrick);

  const steamGrates = [[-2.4, -5.2], [2.2, 4.5], [-6.0, -19.0], [8.5, 17.5]];
  steamGrates.forEach(([gx, gz]) => {
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({color:0x06080b,roughness:.87}));
    for(let i=-5;i<=5;i++){
      const strip = new THREE.Mesh(new THREE.BoxGeometry(.046,.017,.68),new THREE.MeshStandardMaterial({color:0x42464a,roughness:.29,metalness:.65}));
      strip.position.set(gx+i*.098,.022,gz);scene.add(strip);
    }
    gr.rotation.x = -Math.PI / 2; gr.position.set(gx, 0.02, gz); scene.add(gr); receiveOn(gr, 'Grate');
  });

  // Sculpted 1940s Fastback Coupe Builder
  function buildNoirCoupe(bodyColor = 0x0d1016, isHero = false) {
    const cg = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.2, metalness: 0.82 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.14, metalness: 0.96 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.88 });
    const whitewall = new THREE.MeshStandardMaterial({ color: 0xdad4c6, roughness: 0.65 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.82 });

    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.14, 0.36); bodyShape.lineTo(-2.16, 0.72);
    bodyShape.quadraticCurveTo(-2.06, 1.02, -1.48, 1.18);
    bodyShape.quadraticCurveTo(-0.82, 1.56, 0.05, 1.56);
    bodyShape.lineTo(0.45, 1.50); bodyShape.lineTo(0.95, 1.02);
    bodyShape.quadraticCurveTo(1.75, 1.00, 2.08, 0.86);
    bodyShape.quadraticCurveTo(2.22, 0.68, 2.16, 0.36); bodyShape.lineTo(-2.14, 0.36);
    const hullGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 1.44, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.08, bevelSegments: 5, curveSegments: 20 });
    hullGeo.translate(0, 0, -0.72); hullGeo.rotateY(-Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, paint); hull.castShadow = isHero; hull.receiveShadow = true; cg.add(hull);

    const fenderShape = new THREE.Shape();
    fenderShape.moveTo(-2.12, 0.32); fenderShape.quadraticCurveTo(-1.82, 0.94, -1.25, 0.92);
    fenderShape.quadraticCurveTo(-0.62, 0.82, -0.45, 0.36); fenderShape.lineTo(0.45, 0.36);
    fenderShape.quadraticCurveTo(0.65, 0.82, 1.32, 0.94); fenderShape.quadraticCurveTo(1.94, 0.96, 2.14, 0.34);
    fenderShape.lineTo(2.14, 0.28); fenderShape.lineTo(-2.12, 0.28);
    const fenderGeo = new THREE.ExtrudeGeometry(fenderShape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 4, curveSegments: 16 });
    fenderGeo.rotateY(-Math.PI / 2);
    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(fenderGeo, paint);
      f.position.x = side > 0 ? 0.96 : -0.70; f.castShadow = isHero; cg.add(f);
    }
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.56), glass);
    ws.position.set(0, 1.24, 0.72); ws.rotation.x = -0.82; cg.add(ws);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.52), glass);
    rw.position.set(0, 1.34, -1.04); rw.rotation.set(0.95, Math.PI, 0); cg.add(rw);
    for (let gx = -0.24; gx <= 0.24; gx += 0.08) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.44, 0.08), chrome);
      slat.position.set(gx, 0.62, 2.22); cg.add(slat);
    }
    [-0.78, 0.78].forEach(hx => {
      const housing = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), chrome);
      housing.scale.set(1, 1, 1.4); housing.position.set(hx, 0.74, 2.02); cg.add(housing);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), new THREE.MeshBasicMaterial({ color: isHero ? 0xffe4b0 : 0x525c6b }));
      lens.position.set(hx, 0.74, 2.23); cg.add(lens);
    });
    const bmpGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.98, 0, -0.06), new THREE.Vector3(0, 0, 0.08), new THREE.Vector3(0.98, 0, -0.06)
    ]), 18, 0.065, 10, false);
    const fBmp = new THREE.Mesh(bmpGeo, chrome); fBmp.position.set(0, 0.36, 2.28); cg.add(fBmp);
    const rBmp = new THREE.Mesh(bmpGeo, chrome); rBmp.position.set(0, 0.38, -2.26); rBmp.rotation.y = Math.PI; cg.add(rBmp);
    [-0.72, 0.72].forEach(tx => {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 12, 20), chrome);
      bezel.position.set(tx, 0.68, -2.18); cg.add(bezel);
      const tl = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), new THREE.MeshBasicMaterial({ color: isHero ? 0xe0281e : 0x541412 }));
      tl.position.set(tx, 0.68, -2.19); cg.add(tl);
    });
    [[-0.90, 1.32], [0.90, 1.32], [-0.90, -1.32], [0.90, -1.32]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.115, 18, 32), rubber); tire.rotation.y = Math.PI / 2; wg.add(tire);
      const ww = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.026, 10, 28), whitewall); ww.rotation.y = Math.PI / 2; ww.position.x = wx > 0 ? 0.098 : -0.098; wg.add(ww);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), chrome);
      hub.rotation.z = wx > 0 ? -Math.PI / 2 : Math.PI / 2; hub.position.x = wx > 0 ? 0.05 : -0.05; wg.add(hub);
      wg.position.set(wx, 0.38, wz); cg.add(wg);
    });
    return cg;
  }

  function addParkedSedan(x, z, rotY) {
    const cg = buildNoirCoupe(0x11151d, false);
    cg.position.set(x, 0, z); cg.rotation.y = rotY; scene.add(cg);
    parkedCars.push(cg);
    addCollider(x - 2.1, x + 2.1, z - 1.2, z + 1.2);
  }
  addParkedSedan(18.5, -26.5, Math.PI / 2 + 0.06);
  addParkedSedan(-20.0, 25.5, -Math.PI / 2 - 0.08);

  const traffic = [[17, 1, 0x3a1416], [-18.5, -1, 0x14222e], [-23.5, 1, 0x26261f]].map(([z, dir, paint], i) => {
    const car = buildNoirCoupe(paint, true);
    car.position.set(-dir * 60, 0, z); car.rotation.y = dir * Math.PI / 2;
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.06, 4.8); car.add(beam);
    scene.add(car);
    return { car, dir, wait: 2 + i * 6 };
  });
  function driveTraffic(dt) {
    for (const v of traffic) {
      if (v.wait > 0) { v.wait -= dt; continue; }
      const dx = playerPos.x - v.car.position.x, dz = playerPos.z - v.car.position.z;
      const braking = dx * v.dir > 0 && dx * v.dir < 6 && Math.abs(dz) < 1.6;
      if (!braking) v.car.position.x += v.dir * 9 * dt;
      if (Math.abs(dx) < 2.5 && Math.abs(dz) < 1.3) playerPos.z = v.car.position.z + (Math.sign(dz) || 1) * 1.3;
      if (v.car.position.x * v.dir > 60) { v.car.position.x = -v.dir * 60; v.wait = 6 + Math.random() * 14; }
    }
  }

  const carGroup = buildNoirCoupe(0x0c0f15, true);
  carGroup.position.set(-1.9, 0, 9.8); carGroup.rotation.y = 0.22; scene.add(carGroup);
  addCollider(-2.95, -0.9, 7.8, 11.8);
  const tailLight = new THREE.PointLight(0xd9261c, 1.2 * PI_LIGHT, 10, 1.7);
  tailLight.position.set(-2.3, 0.8, 7.6); scene.add(tailLight);

  /* =====================================================================
     SEAMLESS WALK-IN INTERIOR: THE LANTERN
     ===================================================================== */
  const woodFloorMat = new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture(), roughness: 0.34, metalness: 0.2 });
  const woodPanelMat = new THREE.MeshStandardMaterial({ map: makeWoodPanelTexture(), roughness: 0.52, metalness: 0.12 });
  const velvetRedMat = new THREE.MeshStandardMaterial({ color: 0x6b161b, roughness: 0.78, metalness: 0.08 });
  const wallpaperMat = new THREE.MeshStandardMaterial({ map: makeWallpaperTexture(), roughness: 0.85 });
  const brassMatShared = new THREE.MeshStandardMaterial({ color: 0xd4a652, roughness: 0.24, metalness: 0.9 });
  const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x3b1e12, roughness: 0.26, metalness: 0.22 });
  const blackLacquerMat = new THREE.MeshStandardMaterial({ color: 0x100e0e, roughness: 0.18, metalness: 0.52 });

  const barFloor = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 7.1), woodFloorMat);
  barFloor.rotation.x = -Math.PI / 2; barFloor.position.set(12.9, 0.02, -1.0); barFloor.receiveShadow = true; scene.add(barFloor);
  receiveOn(barFloor, 'Lantern floor', 'bar');
  const entryMat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.025, 1.35), new THREE.MeshStandardMaterial({ color: 0x361414, roughness: 0.96 }));
  entryMat.position.set(8.35, 0.025, -2.5); scene.add(entryMat);
  receiveOn(entryMat, 'Entry mat', 'bar');

  addBox(0.28, 4.2, 1.31, wallMat, 7.6, 2.1, -3.875, true, true);
  addBox(0.28, 1.65, 1.44, wallMat, 7.6, 3.375, -2.5, true, false);
  addBox(0.28, 1.05, 4.31, wallMat, 7.6, 0.525, 0.37, true, true);
  addBox(0.28, 1.65, 4.31, wallMat, 7.6, 3.375, 0.37, true, false);
  addBox(0.28, 1.5, 0.55, wallMat, 7.6, 1.8, -1.505, true, false);
  addBox(0.28, 1.5, 0.65, wallMat, 7.6, 1.8, 2.2, true, false);
  addCollider(7.46, 7.74, -1.78, 2.525);

  const frostedWin = new THREE.Mesh(
    new THREE.PlaneGeometry(3.15, 1.5),
    new THREE.MeshBasicMaterial({ color: 0xffb862, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  frostedWin.rotation.y = Math.PI / 2; frostedWin.position.set(7.6, 1.8, 0.32); scene.add(frostedWin);
  for (const mz of [-0.45, 0.32, 1.1]) addBox(0.08, 1.52, 0.06, ironMat, 7.56, 1.8, mz, false);
  addBox(0.08, 0.06, 3.16, ironMat, 7.56, 1.8, 0.32, false);

  addBox(10.6, 4.2, 0.28, wallMat, 12.9, 2.1, -4.5, false, true);
  addBox(10.5, 1.35, 0.08, woodPanelMat, 12.9, 0.68, -4.34, false);
  addBox(10.5, 2.85, 0.06, wallpaperMat, 12.9, 2.78, -4.35, false);
  addBox(10.5, 0.08, 0.1, brassMatShared, 12.9, 1.36, -4.32, false);
  addBox(0.12, 1.35, 6.9, woodPanelMat, 18.14, 0.68, -1.0, false);
  addBox(0.08, 2.85, 6.9, wallpaperMat, 18.15, 2.78, -1.0, false);
  addBox(0.14, 0.08, 6.9, brassMatShared, 18.12, 1.36, -1.0, false);

  lanternSouthWallMat = new THREE.MeshStandardMaterial({ map: makeWoodPanelTexture(), roughness: 0.56, transparent: true, opacity: 1 });
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.2, 0.28), lanternSouthWallMat);
  southWall.position.set(12.9, 2.1, 2.5); scene.add(southWall);
  addCollider(7.6, 18.2, 2.36, 2.64);

  lanternRoofMat = new THREE.MeshStandardMaterial({ map: makeTinCeilingTexture(), roughness: 0.5, metalness: 0.35, transparent: true, opacity: 1, side: THREE.DoubleSide });
  const barCeiling = new THREE.Mesh(new THREE.PlaneGeometry(10.7, 7.1), lanternRoofMat);
  barCeiling.rotation.x = Math.PI / 2; barCeiling.position.set(12.9, 4.18, -1.0); scene.add(barCeiling);

  lanternDoorPivot = new THREE.Group();
  lanternDoorPivot.position.set(7.6, 0, -3.18);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.48, 1.34), mahoganyMat);
  doorPanel.position.set(0, 1.24, 0.67); lanternDoorPivot.add(doorPanel);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.92), new THREE.MeshBasicMaterial({ color: 0xffb862, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
  doorGlass.rotation.y = Math.PI / 2; doorGlass.position.set(0.06, 1.72, 0.67); lanternDoorPivot.add(doorGlass);
  const doorPushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 12), brassMatShared);
  doorPushBar.rotation.x = Math.PI / 2; doorPushBar.position.set(-0.08, 1.12, 0.67); lanternDoorPivot.add(doorPushBar);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), brassMatShared);
  doorKnob.position.set(0.09, 1.08, 1.16); lanternDoorPivot.add(doorKnob);
  scene.add(lanternDoorPivot);

  addBox(1.3, 0.14, 2.4, ironMat, 6.95, 2.65, -2.5);
  const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: makeNeonTexture(), transparent: true }));
  neonSign.material.color.multiplyScalar(2.9);
  neonSign.position.set(7.42, 3.55, -2.5); neonSign.rotation.y = -Math.PI / 2; scene.add(neonSign);
  const neonLight = new THREE.PointLight(0xff7236, 2.3 * PI_LIGHT, 18, 1.5);
  neonLight.position.set(6.4, 3.4, -2.5); scene.add(neonLight);

  addBox(5.8, 1.12, 0.66, mahoganyMat, 13.4, 0.56, -2.72, false);
  addBox(6.0, 0.08, 0.84, new THREE.MeshStandardMaterial({ color: 0x26120a, roughness: 0.16, metalness: 0.3 }), 13.4, 1.14, -2.72, false);
  const footRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 5.7, 16), brassMatShared);
  footRail.rotation.z = Math.PI / 2; footRail.position.set(13.4, 0.22, -2.28); scene.add(footRail);
  addCollider(10.4, 16.35, -3.12, -1.85);

  const regGroup = new THREE.Group();
  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.38), brassMatShared);
  regBase.position.set(0, 0.17, 0); regGroup.add(regBase);
  const regTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 16), brassMatShared);
  regTop.rotation.z = Math.PI / 2; regTop.position.set(0, 0.40, -0.02); regGroup.add(regTop);
  const regDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.10), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }));
  regDisplay.position.set(0, 0.54, 0); regGroup.add(regDisplay);
  regGroup.position.set(11.3, 1.18, -2.72); scene.add(regGroup);

  const barMirror = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.85), new THREE.MeshStandardMaterial({ color: 0x2b241c, roughness: 0.08, metalness: 0.92 }));
  barMirror.position.set(13.4, 2.15, -4.27); scene.add(barMirror);
  [1.35, 1.85, 2.38].forEach((sy, tier) => {
    addBox(5.6, 0.06, 0.28, mahoganyMat, 13.4, sy, -4.16, false);
    const bottleCols = [0xc97b1e, 0x2f7d40, 0xa82620, 0xd8a836, 0xd0e0ea, 0x6c243c];
    for (let bx = 10.9; bx <= 15.9; bx += 0.52) {
      const mat = new THREE.MeshStandardMaterial({
        color: bottleCols[(Math.round(bx * 3) + tier) % bottleCols.length],
        roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.86
      });
      const bp = [new THREE.Vector2(0, 0), new THREE.Vector2(0.065, 0), new THREE.Vector2(0.072, 0.18), new THREE.Vector2(0.032, 0.28), new THREE.Vector2(0.025, 0.36), new THREE.Vector2(0, 0.36)];
      const bot = new THREE.Mesh(new THREE.LatheGeometry(bp, 14), mat);
      bot.position.set(bx, sy + 0.03, -4.16 + ((bx % 0.4) * 0.1 - 0.02));
      scene.add(bot);
    }
  });

  for (const sx of [11.2, 12.3, 13.4, 14.5, 15.6]) {
    const st = new THREE.Group();
    st.add(new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.07, 0.08), new THREE.Vector2(0.045, 0.68), new THREE.Vector2(0.16, 0.72)], 20), brassMatShared));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 12, 24), brassMatShared);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.28; st.add(ring);
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.13, 24), velvetRedMat);
    cushion.position.y = 0.76; st.add(cushion);
    st.position.set(sx, 0, -2.02); scene.add(st); solidShadows(st);
  }

  [9.4, 12.1, 14.8].forEach((bx, idx) => {
    const bg = new THREE.Group();
    for (const side of [-1, 1]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 1.32), velvetRedMat); seat.position.set(side * 0.68, 0.23, 0); bg.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.12, 1.32), velvetRedMat); back.position.set(side * 0.90, 0.76, 0); bg.add(back);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 1.34), mahoganyMat); trim.position.set(side * 0.90, 1.34, 0); bg.add(trim);
    }
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.72, 18), ironMat); leg.position.y = 0.36; bg.add(leg);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 1.16), mahoganyMat); top.position.y = 0.74; bg.add(top);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.04, 16), brassMatShared); lampBase.position.set(0, 0.79, 0.34); bg.add(lampBase);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 12), brassMatShared); lampStem.position.set(0, 0.96, 0.34); bg.add(lampStem);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 18), new THREE.MeshBasicMaterial({ color: idx === 2 ? 0xffd07a : 0xd99b4c })); shade.position.set(0, 1.16, 0.34); bg.add(shade);
    if (idx === 2) {
      const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.01, 20), new THREE.MeshStandardMaterial({ color: 0xe2d4b8 })); coaster.position.set(-0.18, 0.775, -0.18); bg.add(coaster);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 20), new THREE.MeshStandardMaterial({ color: 0xd8a866, transparent: true, opacity: 0.65, roughness: 0.1 })); glass.position.set(-0.18, 0.825, -0.18); bg.add(glass);
      const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.032, 20), brassMatShared); ash.position.set(0.16, 0.785, -0.10); bg.add(ash);
      const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 12), new THREE.MeshBasicMaterial({ color: 0xede6d6 })); butt.rotation.set(0, 0.4, Math.PI / 2); butt.position.set(0.16, 0.806, -0.10); bg.add(butt);
    }
    bg.position.set(bx, 0, 1.62); scene.add(bg); solidShadows(bg);
    addCollider(bx - 1.0, bx + 1.0, 0.92, 2.38);
  });

  receiveOn(addBox(1.75, 0.24, 3.85, new THREE.MeshStandardMaterial({ color: 0x1e130e, roughness: 0.48 }), 17.25, 0.12, 0.45, true), 'Stage', 'bar');
  addCollider(16.45, 18.2, -1.45, 2.4);

  const pianoG = new THREE.Group();
  const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.24, 1.48), blackLacquerMat); pianoBody.position.y = 0.62; pianoG.add(pianoBody);
  const pKeysBed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 1.42), blackLacquerMat); pKeysBed.position.set(-0.42, 0.72, 0); pianoG.add(pKeysBed);
  for (let kz = -0.6; kz <= 0.6; kz += 0.10) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.085), new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.3 }));
    k.position.set(-0.42, 0.79, kz); pianoG.add(k); barPianoKeyMeshes.push(k);
  }
  const pBench = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.78), mahoganyMat); pBench.position.set(-0.82, 0.23, 0); pianoG.add(pBench);
  pianoG.position.set(17.6, 0.24, -0.58); scene.add(pianoG);

  barBassGroup = new THREE.Group();
  const bassWood = new THREE.MeshStandardMaterial({ color: 0x5c2610, roughness: 0.26, metalness: 0.16 });
  const boutLow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), bassWood); boutLow.scale.set(0.55, 1.05, 1.08); boutLow.position.y = 0.68; barBassGroup.add(boutLow);
  const boutHi = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), bassWood); boutHi.scale.set(0.55, 1.0, 0.96); boutHi.position.y = 1.08; barBassGroup.add(boutHi);
  const bassNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 14), blackLacquerMat); bassNeck.position.y = 1.56; barBassGroup.add(bassNeck);
  const endPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.42, 8), brassMatShared); endPin.position.y = 0.21; barBassGroup.add(endPin);
  barBassGroup.position.set(17.05, 0.24, 0.65); barBassGroup.rotation.set(0, -0.45, -0.14); scene.add(barBassGroup);

  const kick = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.44, 28), new THREE.MeshStandardMaterial({ color: 0x6b181b, roughness: 0.35 }));
  kick.rotation.z = Math.PI / 2; kick.position.set(17.42, 0.56, 1.58); scene.add(kick);
  const kickHead = new THREE.Mesh(new THREE.CircleGeometry(0.30, 28), new THREE.MeshBasicMaterial({ map: makeDrumheadTexture() }));
  kickHead.rotation.y = -Math.PI / 2; kickHead.position.set(17.19, 0.56, 1.58); scene.add(kickHead);
  const snare = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 22), brassMatShared); snare.position.set(17.12, 0.88, 1.16); scene.add(snare);
  const cymStand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.38, 10), brassMatShared); cymStand.position.set(16.95, 0.93, 1.88); scene.add(cymStand);
  barCymbalMesh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.045, 28), brassMatShared); barCymbalMesh.position.set(16.95, 1.62, 1.88); scene.add(barCymbalMesh);

  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.48, 12), brassMatShared); micStand.position.set(16.72, 0.98, 0.02); scene.add(micStand);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 16), new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.18, metalness: 0.95 }));
  micHead.scale.set(0.75, 1.35, 0.85); micHead.position.set(16.72, 1.74, 0.02); scene.add(micHead);

  [[8.9, 2.2, -4.30, 'MILES OF RAIN', 'MIDNIGHT · SET II', '#ffb25a'], [16.2, 2.2, -4.30, 'THE LANTERN', 'QUARTET LIVE', '#d9483b']].forEach(([px, py, pz, t1, t2, col]) => {
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.28), new THREE.MeshBasicMaterial({ map: makeJazzPosterTexture(t1, t2, col) }));
    poster.position.set(px, py, pz); scene.add(poster);
  });

  function makeCeilingFan(x, z) {
    const fg = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), brassMatShared); rod.position.y = 0.17; fg.add(rod);
    fg.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), brassMatShared));
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.022, 0.17), mahoganyMat);
      const a = (i * Math.PI) / 2;
      blade.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
      blade.rotation.y = -a; blade.rotation.x = 0.12; fg.add(blade);
    }
    fg.position.set(x, 3.84, z); scene.add(fg); return fg;
  }
  barFan1 = makeCeilingFan(10.8, -0.35);
  barFan2 = makeCeilingFan(14.5, -0.35);

  [11.4, 13.4, 15.4].forEach(lx => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.38, 8), ironMat); cord.position.set(lx, 3.49, -2.65); scene.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc66e, emissive: 0xff942e, emissiveIntensity: 0.9, side: THREE.DoubleSide }));
    shade.position.set(lx, 2.75, -2.65); scene.add(shade);
  });

  const barLight1 = new THREE.PointLight(0xffb45c, 2.3 * PI_LIGHT, 12, 1.35); barLight1.position.set(12.2, 2.65, -1.8); scene.add(barLight1);
  const barLight2 = new THREE.PointLight(0xff9e4a, 2.0 * PI_LIGHT, 11, 1.4); barLight2.position.set(14.8, 2.45, 0.8); scene.add(barLight2);
  const stageLight = new THREE.PointLight(0xff7a42, 2.2 * PI_LIGHT, 9.5, 1.4); stageLight.position.set(16.6, 3.1, 0.45); scene.add(stageLight);
  barLampLights = [barLight1, barLight2, stageLight];

  // The bulb and the shadow camera share one world position.
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.105, 4.6, 22), ironMat);
  lampPost.position.set(3.4, 2.3, 0.6); lampPost.castShadow = false; // the bulb sits inside the post
  scene.add(lampPost);
  const lampPedestal = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.30, 0.0), new THREE.Vector2(0.28, 0.14),
      new THREE.Vector2(0.22, 0.24), new THREE.Vector2(0.19, 0.36), new THREE.Vector2(0.21, 0.46),
      new THREE.Vector2(0.15, 0.72), new THREE.Vector2(0.13, 0.88), new THREE.Vector2(0.10, 1.02)
    ], 24),
    ironMat
  );
  lampPedestal.position.set(3.4, 0, 0.6); scene.add(lampPedestal);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 18), new THREE.MeshBasicMaterial({ color: 0xffe0ad }));
  lampBulb.position.set(3.4, 4.68, 0.6); scene.add(lampBulb);
  lampBulb.material.color.multiplyScalar(5.);
  for(let i=0;i<6;i++){
    const guard=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.54,6),ironMat);
    guard.position.set(3.4+.208*Math.sin(i*Math.PI/3),4.66,.6+.208*Math.cos(i*Math.PI/3));
    scene.add(guard);
  }
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.26, 16), ironMat);
  lampCap.position.set(3.4, 5.06, 0.6); scene.add(lampCap);
  const sodiumLight = new THREE.PointLight(0xffad52, 3.0 * PI_LIGHT, 26, 1.35);
  sodiumLight.position.copy(lampBulb.position);
  sodiumLight.castShadow = true;
  sodiumLight.shadow.mapSize.set(1024, 1024);
  sodiumLight.shadow.bias = -0.0005;
  sodiumLight.shadow.normalBias = 0.04;
  sodiumLight.shadow.radius = 3;
  sodiumLight.shadow.camera.near = 0.4;
  sodiumLight.shadow.camera.far = 26;
  sodiumLight.shadow.autoUpdate = false;
  sodiumLight.shadow.needsUpdate = true;
  scene.add(sodiumLight);

  /* =====================================================================
     CHARACTERS, VICTIM & FLASHLIGHT
     ===================================================================== */
  const LOOKS = {
    detective: { h: 1.04, w: 1.02, hair: 'short', hairColor: 0x2a1d14, beard: 'stubble', eye: '#4a6070', age: true, jaw: 0.92, extras: ['tie', 'badge'] },
    nell: { h: 0.98, w: 0.93, hair: 'bob', hairColor: 0x7a2c18, eye: '#3f6b4a', lips: '#a0242c', jaw: 0.76, hat: 'none', extras: ['earrings', 'necklace'] },
    frankie: { h: 0.93, w: 0.88, hair: 'curly', hairColor: 0x15100c, beard: 'stubble', jaw: 0.72, nose: 1.3, hat: 'beanie', extras: ['scarf'] },
    dermot: { h: 1.01, w: 1.22, hair: 'bald', hairColor: 0x9a948c, beard: 'moustache', eye: '#37506b', age: true, jaw: 1.04, nose: 1.25, hat: 'paper', prop: 'mug', extras: ['apron'] }
  };
  const PATRON_LOOKS = [
    { h: 0.97, w: 1.08, beard: 'full', hairColor: 0x3a2416 },
    { h: 0.96, w: 0.92, hair: 'long', hairColor: 0xb98f4a, lips: '#a8323c', jaw: 0.78, hat: 'none', extras: ['earrings'] },
    { h: 1.06, w: 0.93, hair: 'slick', glasses: true, hat: 'none' },
    { h: 1.0, w: 1.14, hair: 'bald', beard: 'full', hairColor: 0x55504a, age: true, hat: 'none' },
    { h: 0.95, w: 0.94, hair: 'bun', jaw: 0.78, lips: '#7a2030', hat: 'none' },
    { h: 0.99, w: 0.9, hair: 'curly', hairColor: 0x24140c, jaw: 0.8, glasses: true, hat: 'none' },
    { h: 1.03, w: 1.05, hair: 'slick', hairColor: 0x8d8d92, beard: 'moustache', age: true, hat: 'none' }
  ];

  function paintFace(skin, L) {
    const [cv, c] = makeCanvas(1024, 512);
    c.scale(2, 2); c.lineCap = 'round';
    c.fillStyle = '#' + new THREE.Color(skin).getHexString(); c.fillRect(0, 0, 512, 256);
    const hairCss = '#' + new THREE.Color(L.hairColor || 0x1d1614).getHexString();
    const oval = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
    const curve = (x1, y1, cx, cy, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke(); };
    for (const s of [-1, 1]) {
      const x = 128 + s * 27;
      oval(x + s * 8, 140, 13, 9, 'rgba(170,60,50,0.13)');
      oval(x, 116, 13, 8, 'rgba(60,30,20,0.18)');
      oval(x, 117, 9, 4.6, '#e6e0d6');
      oval(x, 117, 4.3, 4.4, L.eye || '#4a3322');
      oval(x, 117, 2, 2.2, '#0a0808');
      oval(x - 1.5, 115.5, 1.1, 1.1, '#ffffff');
      curve(x - 10, 116, x, 109, x + 10, 116, '#2a1a14', 2.2);
      curve(x - s * 11, 106, x, 100, x + s * 13, 105, hairCss, L.lips ? 2.4 : 4);
      if (L.age) {
        curve(x + s * 12, 118, x + s * 17, 117, x + s * 21, 113, 'rgba(70,35,25,0.45)', 1.2);
        curve(128 + s * 12, 142, 128 + s * 23, 150, 128 + s * 22, 164, 'rgba(70,35,25,0.4)', 1.6);
      }
    }
    if (L.age) for (const y of [84, 92]) curve(104, y, 128, y - 4, 152, y, 'rgba(70,35,25,0.35)', 1.3);
    if (L.beard === 'stubble' || L.beard === 'full') {
      for (let i = 0; i < 1100; i++) {
        const a = Math.random() * 7, r = Math.sqrt(Math.random());
        oval(128 + Math.cos(a) * r * 46, 166 + Math.sin(a) * r * 26, 0.8, 0.8, 'rgba(25,18,14,0.5)');
      }
    }
    const lip = L.lips || '#8a4a44';
    curve(114, 158, 128, 151, 142, 158, lip, 4);
    curve(116, 160, 128, 168, 140, 160, lip, 4.5);
    curve(113, 158, 128, 160, 143, 158, '#3a1512', 1.6);
    const tex = colorTex(cv);
    tex.anisotropy = 4;
    return tex;
  }

  function makeCharacter(coatColor, hatStyle, skin = 0xc2ab8e, L = {}) {
    const g = new THREE.Group(), PI = Math.PI;
    const std = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const coatMat = std(coatColor, 0.62, 0.16), skinMat = std(skin, 0.68), darkMat = std(0x0d0e11, 0.72);
    const brassMat = std(0xc89d4e, 0.28, 0.88), white = std(0xd9d3c4, 0.8);
    const hairMat = std(L.hairColor || 0x1d1614, L.hair === 'slick' ? 0.3 : 0.75);
    function part(parent, geo, mat, x, y, z = 0, name = '') {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.name = name; parent.add(m); return m;
    }
    const ball = r => new THREE.SphereGeometry(r, 16, 12);
    const tube = (top, bottom, len, from, arc) => new THREE.CylinderGeometry(top, bottom, len, 24, 1, from !== undefined, from, arc);
    function makeLeg(x) {
      const hip = new THREE.Group(), knee = new THREE.Group();
      hip.position.set(x, 0.78, 0); knee.position.y = -0.38;
      part(hip, tube(0.112, 0.088, 0.38), darkMat, 0, -0.19);
      part(knee, ball(0.09), darkMat, 0, 0);
      part(knee, tube(0.086, 0.068, 0.36), darkMat, 0, -0.18);
      part(knee, ball(0.076), darkMat, 0, -0.355, 0.075).scale.set(0.9, 0.6, 1.9);
      hip.add(knee); hip.userData.knee = knee; g.add(hip); return hip;
    }
    const leftLeg = makeLeg(-0.14), rightLeg = makeLeg(0.14);
    const slim = hatStyle === 'hair';
    const profile = (slim
      ? [[0, 0], [0.41, 0], [0.37, 0.18], [0.30, 0.40], [0.21, 0.62], [0.195, 0.72], [0.23, 0.88], [0.24, 0.97], [0.15, 1.03], [0.08, 1.06]]
      : [[0, 0], [0.40, 0], [0.37, 0.20], [0.32, 0.44], [0.26, 0.64], [0.275, 0.74], [0.31, 0.90], [0.31, 0.98], [0.18, 1.04], [0.09, 1.06]]
    ).map(([x, y]) => new THREE.Vector2(x, y));
    const torso = part(g, new THREE.LatheGeometry(profile, 32), coatMat, 0, 0.56);
    part(g, tube(0.268, 0.268, 0.078), coatMat, 0, 1.22, 0, 'trim');
    part(g, new THREE.BoxGeometry(0.095, 0.088, 0.032), brassMat, 0, 1.22, 0.262, 'trim');
    if (!slim) for (const bx of [-0.07, 0.07]) for (const by of [1.32, 1.44]) part(g, ball(0.017), darkMat, bx, by, 0.29, 'trim');
    coatMat.side = THREE.DoubleSide;
    part(g, tube(0.11, 0.21, 0.1, 0.35, PI * 2 - 0.7), coatMat, 0, 1.6, 0, 'trim');

    const leftArm = new THREE.Group(); leftArm.position.set(slim ? -0.27 : -0.32, 1.47, 0);
    part(leftArm, ball(0.088), coatMat, 0, 0);
    part(leftArm, tube(0.076, 0.068, 0.32), coatMat, 0, -0.16);
    part(leftArm, ball(0.068), coatMat, 0, -0.32);
    part(leftArm, tube(0.066, 0.056, 0.28), coatMat, 0, -0.46);
    part(leftArm, tube(0.059, 0.058, 0.035), white, 0, -0.59);
    part(leftArm, ball(0.056), skinMat, 0, -0.645).scale.set(0.75, 1.2, 1);
    part(leftArm, tube(0.016, 0.013, 0.07), skinMat, 0, -0.63, 0.055).rotation.x = -0.5;
    const rightArm = leftArm.clone(); rightArm.position.x = -leftArm.position.x;
    g.add(leftArm, rightArm);

    const headGeo = new THREE.SphereGeometry(0.185, 48, 36), pos = headGeo.attributes.position;
    const jaw = L.jaw || 0.86;
    for (let i = 0; i < pos.count; i++) {
      const low = Math.max(0, -pos.getY(i) / 0.185);
      pos.setX(i, pos.getX(i) * (1 - (1 - jaw) * low));
    }
    const head = part(g, headGeo, new THREE.MeshStandardMaterial({ map: paintFace(skin, L), roughness: 0.65 }), 0, 1.76);
    head.scale.set(0.92, 1.06, 0.98);
    g.userData.lids = [-1, 1].map(s => {
      const lid = part(g, ball(0.017), skinMat, s * 0.054, 1.787, 0.17);
      lid.scale.set(1.3, 0.75, 0.45); lid.visible = false; return lid;
    });
    const n = L.nose || 1;
    part(g, ball(0.028), skinMat, 0, 1.745, 0.178).scale.set(0.8 * n, 1.35 * n, n);
    for (const s of [-1, 1]) part(g, ball(0.034), skinMat, s * 0.172, 1.765).scale.set(0.5, 1.1, 0.8);
    part(g, tube(0.07, 0.085, 0.17), skinMat, 0, 1.6);

    const style = L.hair || (slim ? 'bob' : 'short');
    const cap = (r, depth) => new THREE.SphereGeometry(r, 32, 18, 0, PI * 2, 0, depth);
    if (style !== 'bald') {
      const top = part(g, cap(0.194, PI * 0.5), hairMat, 0, 1.775, -0.008);
      top.scale.set(0.95, 1.07, 1.02); top.rotation.x = -0.45;
    }
    const drape = (len, y, r) => part(g, tube(r - 0.02, r, len, 1.15, PI * 2 - 2.3), hairMat, 0, y, -0.012);
    hairMat.side = THREE.DoubleSide;
    if (style === 'bob') drape(0.22, 1.74, 0.21);
    if (style === 'long') drape(0.4, 1.66, 0.23);
    if (style === 'bun') part(g, ball(0.085), hairMat, 0, 1.86, -0.18);
    if (style === 'bald') drape(0.07, 1.755, 0.19);
    if (style === 'curly') for (let i = 0; i < 46; i++) {
      const a = 0.9 + Math.random() * (PI * 2 - 1.8), up = Math.random() * 1.45;
      part(g, ball(0.048), hairMat, Math.sin(a) * Math.cos(up) * 0.18, 1.77 + Math.sin(up) * 0.19, Math.cos(a) * Math.cos(up) * 0.18 - 0.012);
    }
    if (L.beard === 'full') part(g, new THREE.SphereGeometry(0.19, 24, 14, 0, PI, PI * 0.67, PI * 0.33), hairMat, 0, 1.755, 0.004).scale.set(0.92 * jaw + 0.08, 1.12, 1);
    if (L.beard === 'full' || L.beard === 'moustache') part(g, ball(0.018), hairMat, 0, 1.71, 0.178).scale.set(2.8, 0.65, 0.9);
    if (L.glasses) {
      for (const s of [-1, 1]) part(g, new THREE.TorusGeometry(0.034, 0.004, 8, 24), brassMat, s * 0.053, 1.787, 0.19);
      part(g, new THREE.BoxGeometry(0.04, 0.005, 0.005), brassMat, 0, 1.795, 0.192);
    }
    const chest = slim ? 0.245 : 0.305;
    for (const e of L.extras || []) {
      if (e === 'tie') part(g, new THREE.BoxGeometry(0.05, 0.27, 0.015), std(0x6a1c22), 0, 1.42, chest, 'trim');
      if (e === 'badge') part(g, ball(0.035), brassMat, 0.14, 1.43, chest - 0.02, 'trim').scale.z = 0.3;
      if (e === 'earrings') for (const s of [-1, 1]) part(g, ball(0.017), brassMat, s * 0.18, 1.72, 0.01);
      if (e === 'necklace') {
        const neck = part(g, new THREE.TorusGeometry(0.13, 0.012, 8, 24), brassMat, 0, 1.52, 0.02);
        neck.rotation.x = Math.PI / 2;
      }
      if (e === 'scarf') part(g, new THREE.BoxGeometry(0.28, 0.08, 0.06), std(0x4a2a2a), 0, 1.48, 0.18);
      if (e === 'apron') part(g, new THREE.BoxGeometry(0.32, 0.55, 0.04), std(0xe8e0d0), 0, 1.15, 0.22);
    }
    // Hats
    if (hatStyle === 'cap' || L.hat === 'beanie') {
      const hat = part(g, new THREE.CylinderGeometry(0.20, 0.22, 0.12, 16), darkMat, 0, 1.92, 0);
      part(g, new THREE.CylinderGeometry(0.24, 0.24, 0.03, 16), darkMat, 0, 1.86, 0.04);
    } else if (L.hat === 'paper' || hatStyle === 'paper') {
      part(g, new THREE.CylinderGeometry(0.18, 0.20, 0.08, 12), std(0xf0e8d0), 0, 1.90, 0);
    } else if (hatStyle === 'hair') {
      // already handled via hair style
    }
    if (L.prop === 'mug') {
      const mug = part(g, new THREE.CylinderGeometry(0.045, 0.04, 0.09, 12), std(0xeeeeee), 0.22, 1.05, 0.15);
      mug.rotation.z = -0.4;
    }
    g.userData.legs = [leftLeg, rightLeg];
    g.userData.arms = [leftArm, rightArm];
    g.userData.head = head;
    g.scale.set(L.w || 1, L.h || 1, L.w || 1);
    return g;
  }

  // Player, victim, NPCs
  const player = makeCharacter(0x1a1c22, 'cap', 0xc2ab8e, LOOKS.detective);
  player.position.set(0, 0, 14);
  scene.add(player);
  const playerPos = player.position;

  const body = makeCharacter(0x2a2420, 'none', 0x8a7060, { hair: 'short', beard: 'stubble' });
  body.position.set(0, 0.15, -1.1);
  body.rotation.z = Math.PI / 2;
  body.rotation.y = 0.4;
  scene.add(body);

  const nell = makeCharacter(0x3b2a31, 'hair', 0xd0b090, LOOKS.nell);
  nell.position.set(13.0, 0, -3.55);
  scene.add(nell);

  const frankie = makeCharacter(0x262930, 'cap', 0xb09070, LOOKS.frankie);
  frankie.position.set(-3.8, 0, 6.8);
  scene.add(frankie);

  const dermot = makeCharacter(0xb9b2a2, 'cap', 0xc8b090, LOOKS.dermot);
  dermot.position.set(12.4, 0, 34.9);
  scene.add(dermot);

  // Simple patrons in bar
  const patrons = [];
  [[11.2, -2.0], [12.3, -2.0], [14.8, 1.5]].forEach(([x, z], i) => {
    const p = makeCharacter(0x2a2018, 'none', 0xc0a080, PATRON_LOOKS[i % PATRON_LOOKS.length]);
    p.position.set(x, 0, z);
    scene.add(p);
    patrons.push(p);
  });
  // Flashlight
  const flashlight = new THREE.SpotLight(0xfff0c0, 8 * PI_LIGHT, 18, Math.PI / 7, 0.4, 1);
  flashlight.position.set(0, 1.6, 0.4);
  flashlight.target.position.set(0, 1.4, 2);
  scene.add(flashlight); // world space: the body is hidden in first person
  scene.add(flashlight.target);
  flashlight.castShadow = true;
  flashlight.shadow.mapSize.set(1024, 1024);
  flashlight.shadow.camera.near = 0.12;
  flashlight.shadow.camera.far = flashlight.distance;
  flashlight.shadow.camera.updateProjectionMatrix();
  flashlight.shadow.bias = -0.0003;
  flashlight.shadow.normalBias = 0.03;
  flashlight.shadow.radius = 2;

  // Soundstage • all times in seconds on the Web Audio clock.
  // The Lantern plays "Last Call on Harrow", an original 32-bar arrangement.
  // Rendered piano, bass and vibes use FluidSynth / TimGM6mb by Tim Brechbill.
  // The brush kit, room responses, weather and mechanical Foley are synthesized.
  const clips = {"rain": [0.12, 14.8], "glass": [15.16, 10.46], "storm": [25.86, 7.45], "kitchen": [33.55, 11.0], "air": [44.79, 6.7], "clock": [51.73, 2.0], "wheels": [53.97, 6.0], "horn": [60.21, 2.83], "gate": [63.28, 0.8], "motor": [64.32, 2.5], "bell": [67.06, 1.55], "wet0": [68.85, 0.42], "wet1": [69.51, 0.42], "wood0": [70.17, 0.42], "wood1": [70.83, 0.42], "tile0": [71.49, 0.42], "tile1": [72.15, 0.42], "rug0": [72.81, 0.42], "rug1": [73.47, 0.42], "steel0": [74.13, 0.42], "steel1": [74.79, 0.42], "reel": [75.45, 5.9]};
  const clamp01 = x => Math.max(0, Math.min(1,x));
  const curve = x => { x=clamp01(x); return x*x*(3-2*x); };
  const into = t => Math.sin(Math.PI*0.5*t);
  const outOf = t => Math.cos(Math.PI*0.5*t);
  const blend = (a,b,t) => a+(b-a)*t;
  const doorways = [
    // room, opening X/Z, inward axis, opening and room half widths, depth
    ['Lantern',7.6,-2.50,1,0.71,5.1,10.6],
    ['All-Night Diner',-12,24.1,0,1,5,7.1],
    ['Hotel Rex',-1,24.1,0,1,5,7.1],
    ['Pieland',9,31.5,0,0.70,4,7]
  ];
  function acousticSpace(x,y,z,gate=0,width=3.5) {
    if(sable()){
      const b=roomAt(x,z),name=loc4(x,z);
      return {name,label:name,indoor:b?1:0,bar:b===case4Rooms[4]?1:0,upper:0,lift:0,bedroom:0,diner:b===case4Rooms[11]?1:0,lobby:b===case4Rooms[1]?1:0};
    }
    if(docks()){
      const b=roomAt(x,z),name=b?.name||portName(x,z);
      return {name,label:name,indoor:b?1:0,bar:b===dockRooms[1]?1:0,upper:0,lift:0,bedroom:0,diner:0,lobby:0};
    }
    const half=width*.5;
    let name='Street', indoor=0;
    for (const [label,cx,cz,east,opening,radius,depth] of doorways) {
      const normal = east ? x-cx : z-cz;
      const lateral = Math.abs(east ? z-cz : x-cx);
      if (normal < -half || normal > depth || lateral > radius ||
          (east && (z < -4.55 || z > 2.60))) continue;
      // Distance to the opening, including its jambs. Walk along the outside
      // of a solid wall and the room stays quiet.
      const side = Math.max(lateral-opening,0);
      const d = normal<0 ? -Math.hypot(normal,side) : Math.hypot(normal,side);
      const w = curve((d+half)/width);
      if (w > indoor) { indoor=w; name=label; }
    }
    const rex = name==='Hotel Rex';
    const upper = rex ? curve(y/4.22) : 0;
    const cabin = rex ? curve((x-1.65)/.9)*curve((z-24.86)/.55)*curve((26.94-z)/.55)*curve((4-x)/.46) : 0;
    const lift = rex ? Math.max(cabin*.76,clamp01(gate)) : 0;
    const bedroom = upper * curve((z-27.18)/1.64);
    const bar = name==='Lantern' ? indoor : 0;
    const diner = name==='All-Night Diner' || name==='Pieland' ? indoor : 0;
    const label = lift>.55 ? 'Brass cage' : bedroom>.5 ? 'Room 204' :
      upper>.5 ? 'Rex hallway' : indoor<=.01 ? 'Harrow Lane' : name==='Lantern' ? 'The Lantern' : name;
    return {name,label,indoor,bar,upper,lift,bedroom,diner,lobby:rex?indoor*(1-upper)*(1-lift):0};
  }

  function makeSoundstage(ctx,output,bank) {
    const gain = (dst,value=0) => {
      const g=ctx.createGain(); g.gain.value=value; if(dst)g.connect(dst); return g;
    };
    const lp = (dst,hz) => {
      const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=hz;
      f.Q.value=-3; f.connect(dst); return f;
    };
    const pan = dst => {
      const p=ctx.createStereoPanner(); p.connect(dst); return p;
    };
    // Only changed targets are scheduled. Each new envelope continues at the
    // current sample value, including when a player reverses in a doorway.
    const last=new Map();
    function ease(param,value,t,tau=.085,epsilon=.0008) {
      if(last.has(param) && Math.abs(last.get(param)-value)<epsilon) return;
      param.setTargetAtTime(value,t,tau);
      last.set(param,value);
    }
    const master=gain(output);
    const ceiling=ctx.createWaveShaper();
    ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
      const x=i/2048-1, v=Math.abs(x);
      return v<.72 ? x : Math.sign(x)*(.72+.21*Math.tanh((v-.72)/.21));
    });
    ceiling.connect(master);
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-10; limiter.ratio.value=6; limiter.knee.value=5;
    limiter.attack.value=.006; limiter.release.value=.23; limiter.connect(ceiling);
    const ambienceBus=gain(limiter,1), scoreBus=gain(ambienceBus,1);
    const music=gain(scoreBus), rain=gain(ambienceBus), thunder=gain(ambienceBus);
    const effects=gain(limiter), sceneFX=gain(ambienceBus);
    const room=gain(sceneFX), kitchen=gain(sceneFX), tick=gain(sceneFX);
    const musicLP=lp(music,940), bandPan=pan(musicLP), band=gain(bandPan);
    const street=gain(rain), windowRain=gain(rain);
    const rollingLP=lp(thunder,9000), rolling=gain(rollingLP);
    const tracksLP=lp(sceneFX,9200), wheelsPan=pan(tracksLP), wheels=gain(wheelsPan);
    const hornPan=pan(tracksLP), horn=gain(hornPan), motor=gain(effects);
    const clockPan=pan(tick);
    const perspective=lp(kitchen,5200);
    const hum=gain(sceneFX),tube=ctx.createOscillator();tube.frequency.value=100;tube.connect(hum);tube.start();
    // Audio levels and the mute ramp are independent of spatial fades.
    const volume={music,rain,thunder,effects,sceneFX};
    function levels(v,t=ctx.currentTime) {
      ease(master.gain,v.muted?0:v.master,t,v.muted ? .009:.036);
      for(const [key,g] of Object.entries(volume))
        ease(g.gain,v[key==='sceneFX'?'effects':key],t,.025);
    }
    const start = ctx.currentTime+.012;
    function loop(key,dst,offset=0) {
      const s=ctx.createBufferSource(), [from,duration]=clips[key];
      s.buffer=bank.atmos; s.loop=true;
      s.loopStart=from; s.loopEnd=from+duration;
      s.connect(dst); s.start(start,from+offset); return s;
    }
    const bandSource=ctx.createBufferSource();
    bandSource.buffer=bank.lantern;
    bandSource.loop=true;
    bandSource.loopEnd=96;
    bandSource.connect(band);
    bandSource.start(start);
    const weir=gain(sceneFX);
    if(sable())loop('rain',weir,3.1);
    loop('rain',street); loop('glass',windowRain);
    loop('air',room); loop('kitchen',perspective); loop('clock',clockPan);
    const wheelsSource=loop('wheels',wheels);
    const motorSource=loop('motor',motor);
    function play(key,dst,t,level,position=0,speed=1) {
      const [from,duration]=clips[key], s=ctx.createBufferSource();
      const g=gain(dst,level), p=pan(g);
      p.pan.value=position;
      s.buffer=bank.atmos; s.playbackRate.value=speed;
      s.connect(p); s.start(t,from,duration);
      s.onended=()=>{ s.disconnect(); p.disconnect(); g.disconnect(); };
      return s;
    }
    const localPan = (dx,dz,yaw) => (Math.sin(yaw)*dz-Math.cos(yaw)*dx)/Math.max(Math.hypot(dx,dz),.01);
    let priorTrain = -100, previousGate=0, railHorn = null, hornEnd=-1, lastStrike=-10, duckEnd=-1;
    let stride=0, previousX,previousZ,foot=0;
    function walk(x,z,floor,t,running,walking) {
      const ds=Math.hypot(x-previousX,z-previousZ);
      previousX=x; previousZ=z;
      if(!walking||!Number.isFinite(ds)||ds>.65){stride=0;return;}
      stride+=ds;
      const space=running?1.04:.9;
      if(stride<space)return;
      stride-=space;
      const surface=({'Lantern floor':'wood','Upper floor':'wood','Stage':'wood',
        'Lift platform':'steel','Grate':'steel','Entry mat':'rug','Hall runner':'rug',
        'Diner tiles':'tile','Pieland tiles':'tile','Rex lobby':'tile'})[floor]||'wet';
      foot=1-foot;
      play(surface+foot,effects,t,(running ? .48:.34)*(foot?1.05:.97),foot ? .105:-.105,.92+Math.random()*.15);
    }
    function strike(t,manual=false) {
      if(t-lastStrike < (manual?1.65:7.6))return;
      lastStrike=t;
      play('storm',rolling,t+(manual ? .045:.26),1.03,Math.random()*.56-.28,.91+.17*Math.random());
    }
    function recording(switchboard,t) {
      if(t<duckEnd)return;
      duckEnd=t+5.9;
      play('reel',effects,t,.84);
      if(docks()&&bank.radio){
        const voice=ctx.createBufferSource();voice.buffer=bank.radio;voice.connect(gain(effects,1.1));voice.start(t+.3);
      }else if(switchboard) {
        const line=lp(effects,2130);
        const high=ctx.createBiquadFilter();
        high.type='highpass'; high.frequency.value=310; high.connect(line);
        play('horn',high,t+.62,.84,-.08,.985);
        play('gate',high,t+3.66,.8,.08,.94);
      }
    }
    function mix(s,t=ctx.currentTime) {
      const {x,y,z,yaw,trainX,gate,travel,focus}=s;
      const w=acousticSpace(x,y,z,gate,s.width);
      if(sable())ease(weir.gain,1.6*(1-curve(Math.hypot(x+105,z)/35)),t);
      ease(hum.gain,docks()&&roomAt(x,z)===dockRooms[0]?.023:0,t);
      const {indoor,bar,lift,upper,bedroom,diner,lobby}=w;
      const open=outOf(indoor), shut=into(indoor);
      // Orthogonal beds crossfade at equal power. Keep a single jazz timeline
      // and open up its bandwidth gradually to avoid doubled, phasey notes.
      const depth=1-.63*lift-.16*upper+.12*bedroom;
      ease(street.gain,1.02*open,t,.09);
      ease(windowRain.gain,shut*(.49-.17*bar+.07*bedroom)*depth,t,.1);
      ease(room.gain,shut*(.34+.09*upper-.18*bar)*(1-.45*lift),t,.17);
      ease(kitchen.gain,.54*into(diner),t,.09);
      ease(perspective.frequency,w.name==='Pieland'?2300:5100,t,.12,2);
      ease(tick.gain,.25*lobby,t,.1);
      ease(clockPan.pan,.51*localPan(-5.3-x,26-z,yaw),t,.08);
      const doorDist=sable()?Math.hypot(x-61,z+33):docks()?Math.hypot(x+1,z+4):Math.hypot(x-7.6,z+2.5);
      const throughDoor=1/(1+(doorDist/6.8)**2);
      const outsideLevel=.135+.435*throughDoor;
      const roomLevel=(.082-.045*upper)*(1-.85*lift);
      const clubLevel=.95+.15*clamp01((x-8)/9);
      const jazz=bar>0 ? blend(outsideLevel,clubLevel,bar) : blend(outsideLevel,roomLevel,indoor);
      const hf=blend(530+1460*throughDoor,bar>0 ? 14700:380,indoor);
      ease(band.gain,jazz,t,.107);
      ease(musicLP.frequency,hf,t,.12,2);
      const az=sable()?localPan(61-x,-44-z,yaw):docks()?localPan(-6-x,-11-z,yaw):localPan(blend(7.6,16.7,bar)-x,blend(-2.5,.55,bar)-z,yaw);
      ease(bandPan.pan,az*(.54-.32*bar)*(1-.6*(indoor-bar)),t,.087);
      ease(rolling.gain,(1-.48*indoor)*(1-.58*lift),t,.14);
      ease(rollingLP.frequency,blend(10800,780,indoor)*(1-.5*lift),t,.117,2);
      // The viaduct position drives train motion even as the player turns.
      const dz=sable()?114-x:docks()?-15-x:21.5-z, head=trainX+6-((sable()||docks())?z:x);
      const railX=Math.min(head,Math.max(trainX-39-((sable()||docks())?z:x),0));
      const d=Math.hypot(railX,dz,8-y), dh=Math.hypot(head,dz,8-y);
      const atten=(1-.56*indoor)*(1-.69*lift)*(1-.32*upper);
      ease(wheels.gain,.88*atten*(1-curve(d/53)),t,.12);
      ease(tracksLP.frequency,blend(8800,1050,indoor)*(1-.58*lift),t,.13,2);
      ease(wheelsPan.pan,.8*localPan(railX,dz,yaw),t,.11);
      ease(hornPan.pan,.76*localPan(head,dz,yaw),t,.075);
      ease(horn.gain,.93*atten*(1-curve(dh/83)),t,.091);
      const shift=343/(343+12*head/dh);
      ease(wheelsSource.playbackRate,1+(shift-1)*.53,t,.108,.0001);
      if(priorTrain< -38 && trainX>=-38 && trainX< -24) {
        railHorn=play('horn',horn,t,.91,0,shift);
        hornEnd=t+3;
      }
      priorTrain=trainX;
      if(railHorn && t<hornEnd) railHorn.playbackRate.setTargetAtTime(shift,t,.085);
      if(gate>0 && previousGate===0)play('gate',effects,t,.69);
      if(gate<1 && previousGate>=1) {
        play('bell',effects,t,.57,.13);
        play('gate',effects,t+.05,.58,-.02,1.11);
      }
      previousGate=gate;
      ease(motor.gain,travel*.69,t,.06);
      ease(motorSource.playbackRate,.83+.25*travel,t,.08);
      const duck=t<duckEnd;
      ease(ambienceBus.gain,duck ? .27:focus ? .72:1,t,duck ? .043:focus ? .14:.33);
      ease(scoreBus.gain,duck ? .36:focus ? .65:1,t,duck ? .034:focus ? .16:.4);
      return w;
    }
    return {levels,mix,walk,strike,recording};
  }

  // Decode at title time. A real output device is only opened by a user action.
  let sound=null, starting=false, queuedStorm=false, nextStorm=Infinity;
  let panelOpen=false, lastPanel=0, fadeWidth=3.5;
  const mixInputs={master:'vol-master',music:'vol-jazz',rain:'vol-rain',thunder:'vol-thunder',effects:'vol-effects'};
  function updateLevels() {
    const v={muted:audioMuted};
    for(const [key,id] of Object.entries(mixInputs)){
      v[key]=Number($(id).value);
      $(id+'-read').textContent=Math.round(v[key]*100);
    }
    fadeWidth=Number($('fade-width').value);
    $('fade-value').textContent=fadeWidth.toFixed(1)+' m';
    $('btn-mute').textContent=audioMuted?'Unmute [M]':'Mute [M]';
    $('btn-mute').setAttribute('aria-pressed',String(audioMuted));
    $('sound-state').textContent=audioMuted?'MUTED':'SOUND';
    $('jazz-toggle').classList.toggle('silent',audioMuted);
    if(sound)sound.levels(v);
  }
  async function prepareSound() {
    const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Decoder)throw new Error('No Web Audio decoder');
    const decoder=new Decoder(2,1,44100);
    async function decode(name,seconds,loops) {
      const source=$('audio-'+name);
      if(!source)throw new Error(`Missing embedded audio asset "${name}"`);
      const encoded=source.textContent.trim();
      if(!encoded)throw new Error(`Embedded audio asset "${name}" is empty`);
      const raw=atob(encoded);
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      const buffer=await decoder.decodeAudioData(bytes.buffer);
      const sr=buffer.sampleRate;
      // Browsers that retain an MP3 encoder delay need the leading pad removed.
      const extra=Math.max(0,buffer.length-Math.round(sr*seconds));
      const offset=extra>sr*.023?Math.min(extra,Math.round(.025057*sr)):0;
      for(let c=0;c<buffer.numberOfChannels;c++){
        const data=buffer.getChannelData(c);
        if(offset)data.copyWithin(0,offset);
        for(const [from,len] of loops){
          const left=Math.round(sr*from),right=Math.round(sr*(from+len))-1;
          if(right>=data.length)continue;
          const delta=(data[right]-data[left])*.5;
          for(let j=0;j<96;j++){
            const amt=delta*(.5+.5*Math.cos(Math.PI*j/96));
            data[left+j]+=amt;data[right-j]-=amt;
          }
        }
      }
      return buffer;
    }
    const [atmos,lantern,radio]=await Promise.all([
      decode('atmos',81.47,['rain','glass','air','clock','kitchen','wheels','motor'].map(k=>clips[k])),
      decode('lantern',96,[[0,96]]),chosen===2?decode('radio',5.112,[]):null
    ]);
    return {atmos,lantern,radio};
  }
  const soundReady=prepareSound().catch(e=>{console.warn('Audio could not be decoded',e);return null;});
  function startAmbient() {
    try {
      if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();
      if(actx.state==='suspended'||actx.state==='interrupted')actx.resume().catch(()=>{});
      if(sound||starting)return;
      starting=true;
      soundReady.then(bank=>{
        if(!bank)throw new Error('Audio unavailable');
        sound=makeSoundstage(actx,actx.destination,bank);
        updateLevels();
        mixPosition();
        if(queuedStorm){sound.strike(actx.currentTime);queuedStorm=false;}
        nextStorm=actx.currentTime+17+Math.random()*17;
      }).catch(e=>{starting=false;console.warn(e);$('sound-state').textContent='AUDIO UNAVAILABLE';});
    } catch(err) {
      starting=false;
      $('sound-state').textContent='AUDIO UNAVAILABLE';
    }
  }

  function playThunder(manual=false) {
    if(mode==='title'||mode==='end')return;
    if(sound){
      sound.strike(actx.currentTime,manual===true);
      nextStorm=actx.currentTime+17+Math.random()*24;
    }else queuedStorm=true;
    lightningLight.shadow.needsUpdate=true;
    flashTime=weatherTime;
    lightningLight.intensity=2.5;
    $('lightning-flash').style.opacity='0.12';
  }
  function mixPosition() {
    if(!sound)return;
    const t=actx.currentTime;
    const p=mode==='intro'?camera.position:playerPos;
    const ride=mode==='ride';
    const gate=ride?clamp01(Math.min(rideT,5-rideT)/.8):0;
    const travel=ride?curve((rideT-.69)/.48)*curve((4.34-rideT)/.52):0;
    const focus=mode==='talk'||mode==='inspect'||mode==='report'||mode==='board';
    const w=sound.mix({x:p.x,y:mode==='intro'?0:p.y,z:p.z,yaw,trainX:sable()?weatherTime*12%290-153:docks()?weatherTime*12%240-80:trainGroup.position.x,gate,travel,focus,width:fadeWidth},t);
    sound.walk(p.x,p.z,sable()?(roomAt(p.x,p.z)?'Upper floor':Math.abs(p.z)<18?'Grate':'Street'):detective.hit?.object.userData.surface.label,t,keys.shift,mode==='play');
    if(mode!=='end' && t>=nextStorm)playThunder();
    if(panelOpen && (t>lastPanel+.045 || lastPanel===0)){
      lastPanel=t;
      $('mix-room').textContent=w.label;
      $('mix-depth').style.transform='translateX('+ (w.indoor*100).toFixed(1)+'%)';
      $('mix-amount').textContent=Math.round(w.indoor*100)+'% inside';
    }
  }
  function setMixer(value) {
    panelOpen=value;
    if(panelOpen && document.pointerLockElement)document.exitPointerLock();
    $('jazz-panel').classList.toggle('open',panelOpen);
    $('jazz-toggle').setAttribute('aria-expanded',String(panelOpen));
    lastPanel=0;
    if(!panelOpen && $('jazz-widget').contains(document.activeElement))document.activeElement.blur();
  }
  function muteSound() {
    audioMuted=!audioMuted;
    updateLevels();
  }

  // UI helpers
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function updateStats() {
    if(sable()){
      $('stat-clues').textContent=case4Count()+'/16';$('stat-ded').textContent=deductions.size+'/7';
      $('loc-pill').textContent=loc4(playerPos.x,playerPos.z);status4();return;
    }
    $('stat-clues').textContent = CASE.clues.filter(c => examined.has(c.id)).length + '/' + CASE.clues.length;
    $('stat-ded').textContent = deductions.size + '/' + CASE.deductions.length;
    const loc = inPie(playerPos.x, playerPos.z) ? 'PIELAND' : (playerPos.x > 7.5 && playerPos.z < 2.6 && playerPos.z > -4.6 ? 'THE LANTERN' : 'HARROW LANE');
    $('loc-pill').textContent = roomAt(playerPos.x, playerPos.z)?.name || (docks()?portName(playerPos.x,playerPos.z):loc);
    if (level) $('loc-pill').textContent += docks()?' · CATWALK':' · FLOOR 2';
  }
  function addNote(text) {
    if (!notes.includes(text)) notes.push(text);
    const n = $('notes');
    n.style.display = 'block';
    n.innerHTML = '<b>NOTES</b>' + (sable()?notes.slice(-2):notes).map(x => '<i>' + x + '</i>').join('');
  }

  // Dialogue
  function openDialogue(person) {
    mode = 'talk';
    const node = person.nodes.s;
    showNode(person, node);
  }
  function showNode(person, node) {
    const box = $('box');
    box.style.display = 'block';
    const trust = witnessTrust[person.id] || 45;
    box.innerHTML = `
      <div class="dlg-head">
        <span>${person.name}</span>
        <div class="trust-wrap">Trust <div class="trust-bar"><div class="trust-fill" style="width:${Math.max(0,Math.min(100,trust))}%"></div></div></div>
      </div>
      <p>${node.t}</p>
      ${node.c.map((c, i) => `<button data-i="${i}">${c[0]}</button>`).join('')}
    `;
    box.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        const c = node.c[+btn.dataset.i];
        const [text, next, dTrust, req, minTrust] = c;
        if (req && !flags.has(req) && !examined.has(req)) { toast('Need more evidence first.'); return; }
        if (minTrust && trust < minTrust) { toast('Not trusted enough yet.'); return; }
        if (dTrust) witnessTrust[person.id] = Math.max(0, Math.min(100, (witnessTrust[person.id] || 45) + dTrust));
        if (node.set) flags.add(node.set);
        if (!next) { closeDialogue(); return; }
        const nxt = person.nodes[next];
        if (nxt) showNode(person, nxt); else closeDialogue();
      };
    });
  }
  function closeDialogue() {
    $('box').style.display = 'none';
    mode = 'play';
  }

  // Inspection
  let turntableScene, turntableCam, turntableRenderer, turntableObj;
  // Only the currently examined document needs a readable, full-size texture.
  let paperFace=null;
  function printDocument4(clue,model){
    if(!clue.art)return;
    if(!paperFace){
      const [cv,c]=makeCanvas(512,344),tex=colorTex(cv);
      paperFace={cv,c,tex,mesh:new THREE.Mesh(new THREE.PlaneGeometry(.607,.408),new THREE.MeshBasicMaterial({map:tex}))};
      paperFace.mesh.position.set(0,.085,0);paperFace.mesh.rotation.x=-Math.PI/2
    }
    const {c,tex,mesh}=paperFace;
    c.fillStyle='#d8c8a5';c.fillRect(0,0,512,344);
    c.strokeStyle='#655536';c.lineWidth=2;c.strokeRect(10,10,492,324);
    c.lineWidth=1;c.strokeStyle='#b1a080';
    for(let j=95;j<328;j+=32){c.beginPath();c.moveTo(24,j);c.lineTo(488,j);c.stroke()}
    c.fillStyle='#67261c';c.textAlign='center';c.font='bold 32px Georgia';
    c.fillText(clue.name.toUpperCase(),256,54,451);c.fillRect(24,72,464,3);
    c.textAlign='left';c.font='bold 23px monospace';c.fillStyle='#283539';
    const inscription={
      statement:['MONDAY   /   11:10 PM','YELLOW OILSKIN','NORTH PARAPET','WITNESS   F. DOYLE','“CLIMBED”'],
      second:['… I cannot go on putting','my name to it.','By the time you act, I will','be where you cannot','overrule me.        M.'],
      slip:['ELLERY, M.    06:20','LUNGS    WATER, CLEAR','SILT     NONE','TRACE    BLUE','                    Ink?'],
      table:['RIVER SABLE   /   TUE','11:10     EBB     EAST','01:10     EBB     EAST','01:40     SLACK','01:41     FLOOD   WEST'],
      barge:['PATIENCE   /   COAL','MON INTO TUE','1:02.  Swung.','Early.','               →'],
      chalk:['CUTLER’S ALLEY','1:00   ━━━','1:05   ━━━━━','1:10   ━━━━━━━   Lamp'],
      order:['TEST INUNDATION','THE SHALLOWS','OPEN SLUICE 3','TUESDAY NIGHT   1:40','                 C.S.'],
      first:['Dear Dr. Sayle,','I resign my post as','gauge keeper. Tomorrow','I shall put the true readings','before the State Inquiry…'],
      meter:['MODEL ROOM    MON','11:48 PM    PUMPS 1 + 2','LOAD        FULL','ENGINEER    C. SAYLE'],
      call:['REGENT   /   SUITE 6','12:15 AM   90 SEC','CONSERVANCY','DR. SAYLE','            for A. VAIL'],
      laundry:['TUE    06:50','C.S.    WHITE SHIRT','BLUE AT BOTH CUFFS','CUSTOMER ASKS FOR IT','TO BE BOILED'],
      fund:['BENEVOLENT FUND','THU     CREDIT    $450','THU     CREDIT    $500','PAID     MODEL ROOM','+ STATE INQUIRY    ?'],
      tobacco:['ACCOUNT    A. VAIL','TURKISH    GOLD BAND','BY THE TIN','COLLECTED BY','H. ROURKE']
    };
    (inscription[clue.id]||[clue.note]).forEach((l,i)=>c.fillText(l,32,121+i*41,447));
    if(clue.id==='slip'||clue.id==='laundry'){
      c.fillStyle='#1b5485aa';for(let j=0;j<8;j++){c.beginPath();c.arc(409+12*Math.sin(j),209+j*6,6+j%4,0,Math.PI*2);c.fill()}
    }
    tex.needsUpdate=true;model.add(mesh)
  }
  function openEvidence(clue) {
    if (clue.req && !flags.has(clue.req)) { toast(clue.lock); return; }
    activeClue = clue;
    examined.add(clue.id);
    if (clue.marker) clue.marker.visible = true;
    if (clue.note) addNote(clue.note);else if(sable()&&clue.trail)addNote(clue.name+' · '+clue.t);
    if (clue.flag) flags.add(clue.flag);
    updateStats();
    $('inspect-title').textContent = clue.name;
    $('inspect-tag').textContent = clue.tag || 'EVIDENCE';
    $('inspect-desc').textContent = clue.tAlt && flags.has(clue.altFlag) ? clue.tAlt : clue.t;
    $('inspect-note').textContent = clue.note || '';
    $('tape-controls').classList.toggle('visible', clue.id === 'tape' || !!clue.tape);
    $('tape-label').textContent=docks()?'CALDER · CHANNEL 7':clue.tape?'HOTEL REX · 12:16 AM':'SIDE A · 1:28 AM';
    $('tape-play').textContent=cassettePlayed?'▶ Replay tape':'▶ Play tape';
    if(!cassettePlayed)$('tape-transcript').textContent='Play the tape to reveal the transcript.';
    $('inspect-modal').classList.add('open');
    mode = 'inspect';
    // simple turntable
    if (!turntableRenderer) {
      turntableRenderer = new THREE.WebGLRenderer({ canvas: $('turntable-canvas'), antialias: true, alpha: true });
      turntableRenderer.setSize(400, 260);
      turntableScene = new THREE.Scene();
      turntableCam = new THREE.PerspectiveCamera(40, 400/260, 0.1, 20);
      turntableCam.position.set(0, 0.6, 2.2);
      turntableScene.add(new THREE.AmbientLight(0xffffff, 0.8));
      const dir = new THREE.DirectionalLight(0xffffff, 1.2); dir.position.set(2, 3, 2); turntableScene.add(dir);
    }
    if(turntableObj){
      turntableScene.remove(turntableObj);
      if(turntableObj.userData.discard){
        turntableObj.geometry?.dispose();
        if(Array.isArray(turntableObj.material))turntableObj.material.forEach(material=>material.dispose());
        else turntableObj.material?.dispose();
      }
    }
    turntableCam.lookAt(0,0,0);
    turntableObj = clue.model?clue.model.clone():new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.4), new THREE.MeshStandardMaterial({ color: 0x8a5a3a }));
    if(!clue.model)turntableObj.userData.discard=true;
    if(clue.model){turntableObj.visible=true;turntableObj.position.set(0,0,0);turntableObj.scale.setScalar(1.95);turntableObj.rotation.x=.55;}
    if(sable()&&clue.art){
      turntableObj.rotation.set(1.16,0,0);turntableObj.scale.setScalar(2.92);
      printDocument4(clue,turntableObj)
    }
    turntableScene.add(turntableObj);
  }
  function closeInspect() {
    $('inspect-modal').classList.remove('open');if(sable())current4();
    mode = 'play';
  }

  // Board
  function openBoard() {
    if(mode!=='play'&&mode!=='board')return;
    mode = 'board';
    $('board-modal').classList.add('open');
    const pins = $('board-pins');
    selectedPin=null;
    $('dock-guide').hidden=!docks()&&!sable();
    if(sable())$('dock-guide').textContent='16 exhibits · File 16 has two pins, the fund ledger and tobacco book. Gold marks evidence, teal marks witnesses and silver marks other leads. '+case4Goal();
    if(docks())$('dock-guide').textContent='NORTH · Dispatch above the stairs  /  WEST · St. Jude’s  /  CENTRE · Salt & Anchor  /  QUAY · Kestrel A and Cold Store B  /  WATERFRONT from west to east · Skiff, Pier 7, Marrow. Your position · '+$('loc-pill').textContent;
    pins.innerHTML = '';
    CASE.clues.forEach(cl => {
      const card = document.createElement('div');
      card.className = 'pin-card' + (examined.has(cl.id) ? '' : ' locked');
      card.innerHTML = `<b>${cl.name}</b>${examined.has(cl.id) ? cl.note || '' : sable()&&cl.id==='chalk'&&night.washed?'Washed away · use the barge log':(sable()||docks())?cl.tag:'???'}`;
      card.onclick = () => {
        if (!examined.has(cl.id)) return;
        if (!selectedPin) { selectedPin = cl.id; card.classList.add('selected'); }
        else if(selectedPin===cl.id){selectedPin=null;card.classList.remove('selected')}
        else if (selectedPin !== cl.id) {
          const pair = [selectedPin, cl.id].sort().join('|');
          const ded = CASE.deductions.find(d => d.pair.slice().sort().join('|') === pair || (d.alt&&[d.pair[0],d.alt].sort().join('|')===pair));
          if(docks()&&ded?.id==='alibi'&&!flags.has('checked'))toast('Play the dispatch tape first.');
          else if (ded && !deductions.has(ded.id)) {
            deductions.add(ded.id);
            if(sable()){night.links[ded.id]=[selectedPin,cl.id];current4()}
            if (ded.set) flags.add(ded.set);
            toast('Deduction: ' + ded.title);
            updateStats();openBoard();
          }
          selectedPin = null;
          document.querySelectorAll('.pin-card.selected').forEach(el => el.classList.remove('selected'));
          requestAnimationFrame(drawBoardLines);
        }
      };
      pins.appendChild(card);
    });
    const list = $('ded-list');
    list.innerHTML = CASE.deductions.map(d => `<div class="ded-item ${deductions.has(d.id)?'solved':''}"><b>${d.title}</b>${(!docks()&&!sable())||deductions.has(d.id)?d.desc:'Unresolved'}</div>`).join('');
    if(sable()&&notes.length){
      const log=document.createElement('details');log.className='ded-item';log.innerHTML='<summary>Field notes ('+notes.length+')</summary>'+notes.map(x=>'<p>'+x+'</p>').join('');list.appendChild(log);
    }
    drawBoardLines();
  }
  function drawBoardLines() {
    const svg = $('board-lines');
    svg.innerHTML = '';
    // simple: draw lines for solved pairs if both examined
    CASE.deductions.forEach(d => {
      if (!deductions.has(d.id)) return;
      const rect=svg.getBoundingClientRect();
      const ids=sable()?night.links[d.id]||d.pair:d.pair;
      const cards=ids.map(id=>$('board-pins').children[CASE.clues.findIndex(c=>c.id===id)]);
      if(cards.some(card=>!card))return;
      const pts=cards.map(card=>{
        const b=card.getBoundingClientRect();
        return [b.left+b.width/2-rect.left,b.top-rect.top];
      });
      if(pts.some(([x,y])=>!Number.isFinite(x)||!Number.isFinite(y)))return;
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      for(const [i,[x,y]] of pts.entries()){line.setAttribute('x'+(i+1),x);line.setAttribute('y'+(i+1),y)}
      line.setAttribute('stroke','#b81f22');line.setAttribute('stroke-width','2.4');svg.appendChild(line);
    });
  }
  function closeBoard() { $('board-modal').classList.remove('open'); mode = 'play'; selectedPin = null; }

  // Report
  function openReport() {
    if(mode!=='play')return;
    mode = 'report';
    $('report-modal').classList.add('open');
    const opts = $('report-options');
    opts.innerHTML = CASE.decide.filter(d => (!d.ifFlag || flags.has(d.ifFlag)) && (!d.ifDed || deductions.size >= d.ifDed))
      .map(d => `<button class="report-opt" data-id="${d.id}">${d.t}</button>`).join('');
    if(sable()){
      document.querySelector('#report-modal p').textContent=(night.held?'Bram has secured Sluice 3.':night.ended?'Sluice 3 opened at 1:40.':'Filing ends the night. Without proof Bram will open Sluice 3.')+' The murder charge is a separate decision.';
      opts.innerHTML=CASE.decide.map(d=>{const missing=need4(d.id);return '<button class="report-opt" data-id="'+d.id+'" '+(missing?'disabled':'')+'>'+d.t+(missing?'<small>Needs '+missing+'</small>':'')+'</button>'}).join('');
    }
    opts.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        const dec = CASE.decide.find(x => x.id === btn.dataset.id);
        if(sable()&&need4(dec.id))return;const result = sable()?closeFile4(dec):dec.r();$('report-modal').classList.remove('open');
        $('ov').style.display = 'flex';
        $('ov').innerHTML = `<h2>CASE CLOSED</h2><h1>${CASE.title}</h1><div class="truth-box">${result}</div><p class="sub">${CASE.truth}</p><button class="primary-btn" onclick="location.reload()">Play Again</button>`;
        mode = 'end';$('river-hud').hidden=true;
      };
    });
  }
  function closeReport() { $('report-modal').classList.remove('open'); mode = 'play'; }

  // Movement & loop
  function roomAt(x, z) {
    if(sable())return case4Rooms.find(b=>x>b.x1&&x<b.x2&&z>b.z1&&z<b.z2)||null;
    if(docks())return dockRooms.find(b=>x>b.x1&&x<b.x2&&z>b.z1&&z<b.z2)||null;
    roomAt.list || (roomAt.list = [['THE LANTERN', 7.6, 18.2, -4.55, 2.6], ['ALL-NIGHT DINER', -17, -7, 24, 31.2], ['HOTEL REX', -6, 4, 24, 31.2]].map(([name, x1, x2, z1, z2]) => ({ name, x1, x2, z1, z2 })));
    for (const r of roomAt.list) if (x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) return r;
    return null;
  }
  const velocity = new THREE.Vector3();
  let yaw = Math.PI, pitch = 0;
  const EYE = 1.65;
  let introClock=0,introT = 0, bob = 0;
  const introPath = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const lookA = new THREE.Vector3(), lookB = new THREE.Vector3();

  function lockPointer() {
    if(mode!=='play'||panelOpen||document.pointerLockElement)return;
    try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  function look(dx, dy) {
    yaw -= dx * 0.0023;
    pitch = Math.max(-1.56, Math.min(1.56, pitch - dy * 0.0023));
  }
  document.addEventListener('mousemove', e => {
    if (mode !== 'play') return;
    // pointer lock, or click-drag on the scene when lock is unavailable
    if (document.pointerLockElement === canvas || (e.buttons & 1 && e.target === canvas)) look(e.movementX, e.movementY);
  });
  document.addEventListener('click', e => {
    if ($('jazz-widget').contains(e.target))return;
    if (panelOpen && e.target===canvas)setMixer(false);
    if (mode==='play'&&!document.pointerLockElement)lockPointer();
  });

  function startIntro() {
    mode = 'intro'; introClock=performance.now();introT = 0; yaw = Math.PI; pitch = 0;
    const p = player.position, f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const at = (back, side, y) => p.clone().addScaledVector(f, -back).addScaledVector(r, side).setY(y);
    player.rotation.y = yaw; player.visible = true;
    introPath.v0.copy(at(4.2, 1.0, 3.4));
    introPath.v1.copy(at(0.9, 0.55, 2.3));
    introPath.v2.copy(at(0, 0, EYE));
    lookA.copy(at(-5, 0, 1.5)); lookB.copy(at(-10, 0, EYE));
    if(sable()){
      yaw=0;player.rotation.y=0;introPath.v0.set(2,4,-28);introPath.v1.set(.5,2.6,-24);
      introPath.v2.set(0,EYE,-22);lookA.set(0,1,0);lookB.set(0,EYE,-12)
    }
    trainGroup.position.x = -30; // a train passes during the opening shot
    if(docks()){
      yaw=0;player.rotation.y=0;
      introPath.v0.set(-16.2,4.6,-25.5);introPath.v1.set(-15.4,2.65,-21.7);introPath.v2.set(-15,EYE,-20);
      lookA.set(-12,1.55,-5);lookB.set(-15,EYE,0);
    }
    if (typeof playThunder === 'function') playThunder();
  }

  function placeFlashlight() {
    camera.updateMatrixWorld();
    camera.localToWorld(flashlight.position.set(0.28, -0.26 + Math.sin(bob * 2) * 0.012, -0.1));
    camera.localToWorld(flashlight.target.position.set(Math.sin(bob) * 0.04, -0.1, -7));
  }

  function setFov(v) {
    if (camera.fov !== v) { camera.fov = v; camera.updateProjectionMatrix(); }
  }

  function updatePlayer(dt) {
    if(mode!=='play'&&document.pointerLockElement)document.exitPointerLock();
    if (mode === 'ride') { rideStep(dt); placeFlashlight(); return; }

    if (mode === 'intro') {
      introT = Math.min(1, introT + ((sable()||docks())?Math.min(.5,(performance.now()-introClock)/1000):dt) / 4);
      introClock=performance.now();const k = introT * introT * (3 - 2 * introT);
      introPath.getPoint(k, camera.position);
      camera.lookAt(lookA.clone().lerp(lookB, k));
      setFov(46 + 24 * k);
      player.visible = k < 0.82; // hide before the camera enters the hat
      placeFlashlight();
      if(introT===1){if(docks())playerPos.set(-15,0,-20);mode='play';if(sable())interview4(person4('rosa'));else lockPointer()}
      return;
    }
    if (mode !== 'play') return;
    player.visible = false; setFov(70);
    if (keys['q']) yaw += 1.8 * dt;
    if (keys['r']) yaw -= 1.8 * dt;
    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    velocity.set(0, 0, 0);
    if (keys['w'] || keys['arrowup']) velocity.add(forward);
    if (keys['s'] || keys['arrowdown']) velocity.sub(forward);
    if (keys['a'] || keys['arrowleft']) velocity.sub(right);
    if (keys['d'] || keys['arrowright']) velocity.add(right);
    if (velocity.lengthSq() > 0.0001) {
      const speed = sable()?(keys['shift']?6.1:3.6):keys['shift'] ? 4.4 : 2.9;
      velocity.normalize().multiplyScalar(speed * dt);
      const [px, pz] = resolveCollision(playerPos.x + velocity.x, playerPos.z + velocity.z, 0.4);
      playerPos.x = px; playerPos.z = pz; if(docks()&&!level)playerPos.y=stairY(px,pz);
      bob += dt * speed * 2.2;
    }
    player.rotation.y = yaw;
    camera.position.set(playerPos.x, playerPos.y + EYE + Math.sin(bob * 2) * 0.025, playerPos.z);
    camera.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
    placeFlashlight();

    // Lantern door
    if (lanternDoorPivot) {
      const dx = playerPos.x - 7.6, dz = playerPos.z - (-3.18);
      const nearDoor = Math.hypot(dx, dz) < 2.4;
      const target = nearDoor ? 1.4 : 0;
      doorOpenAngle += (target - doorOpenAngle) * Math.min(1, dt * 4);
      lanternDoorPivot.rotation.y = doorOpenAngle;
    }
  }

  function checkProximity() {
    if (mode !== 'play') return;
    near = null;
    let best = sable()?2.35:1.8;
    CASE.interactions.forEach(item => {
      if(sable()&&!available4(item))return;
      const dx = playerPos.x - item.p[0], dz = playerPos.z - item.p[1];
      const d = Math.hypot(dx, dz);
      if (roomAt(item.p[0], item.p[1]) !== roomAt(playerPos.x, playerPos.z)) return;
      if (item.cab ? !inCab() : (item.floor || 0) !== level) return;
      if (d < best) { best = d; near = item; }
    });
    const prompt = $('prompt');
    if (near) {
      prompt.style.display = 'block';
      prompt.textContent = (near.stairs?'':near.person?'Talk to ':near.ladder?(level?'Descend ':'Climb '):near.nodes ? 'Talk to ' : 'Examine ') + near.name + ' [E]';
    } else prompt.style.display = 'none';
    if (inCab() && (!near || examined.has(near.id))) {
      prompt.style.display = 'block';
      prompt.textContent = (level ? 'Ride down to the lobby' : 'Ride up to Floor 2') + ' [E]';
    }
  }

  // Events
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (mode==='title'||mode==='end')return;
    if (e.code==='KeyM' || e.code==='KeyJ' || (e.key==='Escape' && panelOpen)) {
      if(!e.repeat){
        if(e.code==='KeyM')muteSound();
        else if(e.key==='Escape' || ['play','intro','ride'].includes(mode))setMixer(!panelOpen);
      }
      e.preventDefault(); return;
    }
    if(panelOpen && e.target.tagName==='INPUT' && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      keys[e.key.toLowerCase()]=false;
      return;
    }
    if (mode === 'intro' || mode === 'ride') return;
    if(sable()&&!e.repeat&&(e.code==='KeyP'||(e.key==='Escape'&&mode==='map'))){
      if(mode==='map')closeMap4();else if(mode==='play')map4();return;
    }
    if (mode==='play' && (!actx || actx.state!=='running'))startAmbient();
    if (!e.repeat && mode === 'play') {
      if (e.code === 'KeyV') toggleLab();
      if (e.code === 'KeyH') changeWeatherDetail();
      if (labActive && e.code === 'KeyC') planView = !planView;
      if (labActive && e.code === 'KeyX') showShadows = !showShadows;
    }
    if(e.repeat&&['KeyN','Tab','KeyE','KeyF'].includes(e.code))return;
    if ((mode==='play'||mode==='board')&&(e.key === 'Tab'||e.code==='KeyN')) { e.preventDefault(); mode === 'board' ? closeBoard() : openBoard(); }
    if ((mode==='play'||mode==='report')&&e.code==='KeyF') mode === 'report' ? closeReport() : openReport();
    if(mode==='play'&&e.code==='KeyE') {
      checkProximity();
      if (inCab() && (!near || examined.has(near.id))) startRide();
      else if (near) {
        if(sable())handle4(near);else if (near.nodes) openDialogue(near);
        else if(near.ladder)climb();else if(near.t)openEvidence(near);
      }
    }
    if (e.key === 'Escape') {
      if (mode === 'inspect') closeInspect();
      else if (mode === 'board') closeBoard();
      else if (mode === 'report') closeReport();
      else if (mode === 'talk') closeDialogue();
    }
    if (e.key === 'g' || e.key === 'G') toast('You tip your hat.');
    if (mode === 'play' && !document.pointerLockElement) lockPointer();
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  window.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in keys) keys[k] = false; });

  // begin button already attached early
  $('btn-lab').onclick = toggleLab;
  $('btn-board').onclick = () => mode === 'board' ? closeBoard() : openBoard();
  $('btn-report').onclick = () => mode === 'report' ? closeReport() : openReport();
  $('inspect-close').onclick = closeInspect;
  $('board-close').onclick = closeBoard;
  $('report-close').onclick = closeReport;
  $('jazz-toggle').onclick=()=>setMixer(!panelOpen);
  $('desk-close').onclick=()=>setMixer(false);
  $('btn-mute').onclick=muteSound;
  $('btn-test-thunder').onclick=()=>playThunder(true);
  Object.values(mixInputs).forEach(id=>$(id).oninput=updateLevels);
  $('fade-width').oninput=updateLevels;
  updateLevels();
  document.addEventListener('visibilitychange',()=>{
    if(!actx)return;
    if(document.hidden)actx.suspend().catch(()=>{});
    else actx.resume().catch(()=>{});
  });
  $('tape-play').onclick = () => {
    if(sound)sound.recording(!!activeClue?.tape,actx.currentTime);
    if (cassettePlayed) return;
    cassettePlayed = true;
    $('tape-play').textContent='▶ Replay tape';
    if (activeClue && activeClue.tape) {
      flags.add(activeClue.tapeFlag);
      $('tape-transcript').textContent = activeClue.tape;
      return;
    }
    flags.add('tape');
    $('tape-transcript').textContent = '“If something happens to me… Captain Rourke has been taking envelopes every Thursday. The Lantern register is the laundry. I hid the proof behind the brick.”';
    toast('Cassette recorded.');
  };

  function toggleLab() {
    labActive = !labActive;
    document.body.classList.toggle('lab-active', labActive);
    $('btn-lab').classList.toggle('active', labActive);
    $('btn-lab').setAttribute('aria-pressed', String(labActive));
    if (!labActive) { planView = false; showShadows = true; }
    updateLab();
  }

  // Walk-in interiors
  if(DEBUG)window.__clash = colliders.filter(c => [[-17, -7], [-6, 4]].some(([a, b]) => c.x1 < b && c.x2 > a && c.z1 < 31.2 && c.z2 > 24)).map(c => [c.x1, c.x2, c.z1, c.z2]);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tex = (draw, rx, ry) => { const [c, g] = makeCanvas(128, 128); draw(g); return colorTex(c, rx, ry); };
  const checker = std({ roughness: 0.35, map: tex(g => { g.fillStyle = '#d8dde0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#15181c'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, 7, 5) });
  const deco = std({ roughness: 0.85, map: tex(g => { g.fillStyle = '#3a1f26'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#9a7a45'; g.lineWidth = 2; for (let r = 14; r < 64; r += 12) { g.beginPath(); g.arc(64, 128, r, Math.PI, 0); g.stroke(); } }, 8, 4) });
  const marble = std({ roughness: 0.18, map: tex(g => { g.fillStyle = '#cfc6b4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(70,62,55,.45)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(Math.random() * 128, 0); g.bezierCurveTo(Math.random() * 128, 40, Math.random() * 128, 90, Math.random() * 128, 128); g.stroke(); } }, 2, 1) });
  const mint = std({ color: 0x6f8f92, roughness: 0.6 }), chrome = std({ color: 0xc8d0d8, metalness: 0.9, roughness: 0.25 });
  const brass = std({ color: 0xb08a3e, metalness: 0.85, roughness: 0.35 }), darkWood = std({ color: 0x3a2416, roughness: 0.55 });
  const glow = c => new THREE.MeshBasicMaterial({ color: c });
  const glass = std({ color: 0x9fc4cc, transparent: true, opacity: 0.22, roughness: 0.6, depthWrite: false });
  const box = (w, h, d, m, x, y, z, solid = false) => addBox(w, h, d, m, x, y, z, m !== glass, solid); // walls block the train light
  const cyl = (r, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), m); o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; o.position.set(x, y, z); scene.add(o); return o; };

  const REX_SLABS = [[-6, 2, 24, 31.2], [3.8, 4, 24, 31.2], [2, 3.8, 24, 25], [2, 3.8, 26.8, 31.2]];
  function makeRoom(cx, floor, inner, lamp, sign, windows) {
    const face = i => Array.from({ length: 6 }, (_, k) => k === i ? inner : wallMat);
    const roomFloor = box(10, 0.04, 7.2, floor, cx, 0.02, 27.6);
    receiveOn(roomFloor, windows ? 'Diner tiles' : 'Rex lobby', windows ? 'diner' : 'lobby');
    const ceil = std({ color: 0x24201e, roughness: 0.9 });
    for (const [x1, x2, z1, z2] of windows ? [[cx - 5, cx + 5, 24, 31.2]] : REX_SLABS) box(x2 - x1, 0.2, z2 - z1, ceil, (x1 + x2) / 2, 4.1, (z1 + z2) / 2);
    const lamps = [];
    box(0.2, 4, 7.2, face(0), cx - 4.9, 2, 27.6, true);
    box(0.2, 4, 7.2, face(1), cx + 4.9, 2, 27.6, true);
    box(10, 4, 0.2, face(5), cx, 2, 31.1, true);
    for (const x of [cx - 3, cx + 3]) {
      if (windows) {
        box(4, 1, 0.2, face(4), x, 0.5, 24.1, true);
        box(4, 1.2, 0.2, face(4), x, 3.4, 24.1);
        box(3.9, 1.8, 0.04, glass, x, 1.9, 24.1);
        for (const dx of [-2, 0, 2]) box(0.08, 1.8, 0.1, chrome, x + dx, 1.9, 24.1);
      } else box(4, 4, 0.2, face(4), x, 2, 24.1, true);
    }
    box(2, 1.2, 0.2, face(4), cx, 3.4, 24.1);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: makeSignTexture(...sign) }));
    s.position.set(cx, 3.45, 23.98); s.rotation.y = Math.PI; scene.add(s);
    for (const dx of [-2.5, 2.5]) { const l = new THREE.PointLight(lamp, 2.2 * PI_LIGHT, 8, 1); l.position.set(cx + dx, 3.4, 27.6); scene.add(l); lamps.push(l); }
    return lamps;
  }

  // All-Night Diner: cold fluorescent
  const dinerLamps = makeRoom(-12, checker, mint, 0xcfefff, ['ALL-NIGHT DINER', 'EGGS · COFFEE', '#06161c', '#bff4ff', '#4ad0e0'], true);
  for (const x of [-14.5, -9.5]) box(2.6, 0.08, 0.22, glow(0xeaffff), x, 3.94, 27.6);
  box(6, 1.1, 0.7, chrome, -12, 0.55, 28.9, true);
  for (const x of [-14, -12.6, -11.2, -9.8]) { cyl(0.05, 0.7, chrome, x, 0.35, 28.05); cyl(0.26, 0.1, std({ color: 0x8c2a2a }), x, 0.74, 28.05); }
  box(2.4, 1, 0.7, darkWood, -12, 0.5, 30.6, true);
  box(2.2, 0.05, 0.6, std({ color: 0x222222, metalness: 0.8, emissive: 0x3a1204 }), -12, 1.03, 30.6); // griddle
  cyl(0.07, 0.12, std({ color: 0xe8e4da }), -14, 1.16, 28.9);

  // Hotel Rex lobby: warm and faded
  const rexLamps = makeRoom(-1, std({ color: 0x4a3a30, roughness: 0.4 }), deco, 0xffc27a, ['HOTEL REX', 'ROOMS BY THE WEEK', '#1a0c08', '#ffcf8a', '#b08a3e'], false);
  box(2.8, 1.1, 0.7, marble, -3.6, 0.55, 28.9, true);
  box(2, 1, 0.08, darkWood, -3.6, 2, 30.95);
  for (let i = 0; i < 12; i++) box(0.06, 0.18, 0.04, brass, -4.4 + (i % 6) * 0.32, 2.2 - Math.floor(i / 6) * 0.4, 30.88);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 8, 24), brass); ring.rotation.x = Math.PI / 2; ring.position.set(-1, 3.3, 27.2); scene.add(ring);
  cyl(0.02, 0.7, brass, -1, 3.7, 27.2);
  for (let i = 0; i < 8; i++) cyl(0.05, 0.16, glow(0xffe0a8), -1 + Math.cos(i * 0.785) * 0.7, 3.4, 27.2 + Math.sin(i * 0.785) * 0.7);
  box(0.45, 2.4, 0.8, darkWood, -5.55, 1.2, 26, true); // grandfather clock
  cyl(0.24, 0.04, std({ color: 0xe8dcc0 }), -5.31, 2, 26).rotation.z = Math.PI / 2;
  const pendulum = new THREE.Group(); pendulum.position.set(-5.3, 1.6, 26); scene.add(pendulum);
  const bobMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09), brass); bobMesh.position.y = -0.8; pendulum.add(bobMesh);
  for (const x of [2.15, 3.45]) box(0.1, 2.5, 1, darkWood, x, 1.25, 30.45, true); // phone booth
  box(1.4, 0.12, 1, darkWood, 2.8, 2.55, 30.45);
  box(0.24, 0.45, 0.14, std({ color: 0x111111 }), 2.8, 1.5, 30.9);

  // Floor 2: hallway and Room 204
  const FLOOR2 = 4.22;
  const wood = std({ map: makeWoodFloorTexture(), roughness: 0.6 }), plaster = std({ map: deco.map, color: 0x999999, roughness: 0.9 });
  const slab = (x1, x2, z1, z2, y, h, m, solid) => { box(x2 - x1, h, z2 - z1, m, (x1 + x2) / 2, y, (z1 + z2) / 2); if (solid) upper.push({ x1, x2, z1, z2 }); };
  const faced = i => Array.from({ length: 6 }, (_, k) => k === i ? plaster : wallMat);
  for (const [x1, x2, z1, z2] of REX_SLABS) {
    const upperFloor = box(x2 - x1, 0.02, z2 - z1, wood, (x1 + x2) / 2, 4.21, (z1 + z2) / 2);
    receiveOn(upperFloor, 'Upper floor', 'upstairs');
  }
  slab(-6, -5.8, 24, 31.2, 5.9, 3.4, faced(0), true);
  slab(3.8, 4, 24, 31.2, 5.9, 3.4, faced(1), true);
  slab(-6, 4, 24, 24.2, 5.9, 3.4, faced(4), true);
  slab(-6, 4, 31, 31.2, 5.9, 3.4, faced(5), true);
  slab(-6, -3.2, 27.9, 28.1, 5.9, 3.4, plaster, true);
  slab(-1.8, 4, 27.9, 28.1, 5.9, 3.4, plaster, true);
  slab(-3.2, -1.8, 27.9, 28.1, 7.1, 1, plaster);
  slab(-6, 4, 24, 31.2, 7.7, 0.2, std({ color: 0x1c1816 }));
  receiveOn(box(7.3, 0.02, 1.2, std({ color: 0x5a1418, roughness: 1 }), -1.95, 4.24, 26), 'Hall runner', 'upstairs');
  const door = new THREE.Group(); door.position.set(-3.2, FLOOR2, 28); scene.add(door);
  const doorBlock = { x1: -3.2, x2: -1.8, z1: 27.9, z2: 28.1 }; upper.push(doorBlock);
  const part = (w, h, d, m, x, y, z, parent) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o; };
  const roomDoor = part(1.4, 2.4, 0.1, darkWood, 0.7, 1.2, 0, door);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: makeSignTexture('204', '', '#2a1a08', '#ffd98a', '#b08a3e') }));
  plate.position.set(0.7, 1.7, -0.06); plate.rotation.y = Math.PI; door.add(plate);
  slab(-5.8, -3.8, 29.8, 31, FLOOR2 + 0.25, 0.5, std({ color: 0xb8ae9a }), true); // bed
  box(0.7, 0.75, 0.7, darkWood, -1, FLOOR2 + 0.375, 30.4);
  cyl(0.07, 0.12, std({ color: 0xe8e4da }), -0.9, FLOOR2 + 0.82, 30.3).rotation.z = Math.PI / 2;
  box(0.3, 0.01, 0.25, std({ color: 0x2a1406, roughness: 0.2 }), -1.1, FLOOR2 + 0.76, 30.3);
  box(1.4, 1.2, 0.04, glow(0x1c2c48), 1.5, FLOOR2 + 1.6, 30.97);
  box(0.08, 0.2, 0.06, brass, 1.5, FLOOR2 + 1.5, 30.92);
  box(0.16, 0.3, 0.08, glow(0xffb060), -0.5, FLOOR2 + 2.2, 24.24); // sconce
  const hallLamp = new THREE.PointLight(0xffa860, 0, 7, 1), roomLamp = new THREE.PointLight(0xffd8b0, 0, 6, 1);
  hallLamp.position.set(-0.5, FLOOR2 + 2.2, 24.6); roomLamp.position.set(-1.5, FLOOR2 + 2.8, 29.8); scene.add(hallLamp, roomLamp);

  // Brass cage elevator
  const cab = new THREE.Group(), gate = new THREE.Group(); scene.add(cab);
  const elevatorFloor = part(1.8, 0.04, 1.8, darkWood, 2.9, 0.06, 25.9, cab);
  receiveOn(elevatorFloor, 'Lift platform', 'lift');
  part(1.8, 0.08, 1.8, brass, 2.9, 3.2, 25.9, cab);
  for (let i = 0; i <= 8; i++) {
    const d = i * 0.225;
    for (const [x, z] of [[2 + d, 25], [2 + d, 26.8], [3.77, 25 + d]]) part(0.035, 3.2, 0.035, brass, x, 1.6, z, cab);
    part(0.04, 2.6, 0.03, brass, 0, 1.3, d, gate);
    if (i < 8) for (const a of [-1, 1]) for (const y of [0.7, 1.9]) part(0.02, 0.02, 0.42, brass, 0, y, d + 0.112, gate).rotation.x = a;
  }
  gate.position.set(2, 0, 25); cab.add(gate);
  for (const list of [colliders, upper]) list.push({ x1: 2, x2: 3.8, z1: 24.96, z2: 25.04 }, { x1: 2, x2: 3.8, z1: 26.76, z2: 26.84 });

  let rideT = 0, rideFrom = 0, cabMarker = null;
  const inCab = () => !sable() && !docks() && playerPos.x > 2.05 && playerPos.x < 3.8 && playerPos.z > 25 && playerPos.z < 26.8;
  function setCab(h) {
    cab.position.y = playerPos.y = h;
    if (cabMarker) cabMarker.position.y = h + 0.35;
  }
  function startRide() {
    mode = 'ride'; rideT = 0; rideFrom = level;
    playerPos.x = Math.max(playerPos.x, 2.45);
    $('prompt').style.display = 'none';
  }
  function rideStep(dt) {
    rideT = Math.min(5, rideT + dt);
    const k = Math.max(0, Math.min(1, (rideT - 0.8) / 3.4)), e = k * k * (3 - 2 * k);
    gate.scale.z = 0.12 + 0.88 * Math.max(0, Math.min(1, rideT / 0.8, (5 - rideT) / 0.8));
    setCab(FLOOR2 * (rideFrom ? 1 - e : e));
    camera.position.set(playerPos.x, playerPos.y + EYE, playerPos.z);
    if (rideT === 5) { level = rideFrom ? 0 : 1; mode = 'play'; updateStats();lockPointer(); }
  }
  function resetLift() { level = 0; gate.scale.z = 0.12; cabMarker = null; setCab(0); }

  // Viaduct signal box
  box(0.8, 1.4, 0.5, ironMat, -8, 0.7, 21.5, true);
  box(0.1, 0.1, 0.02, glow(0xff3020), -8, 1.2, 21.24);

  function ambience(now) {
    pendulum.rotation.z = Math.sin(now * 0.00314) * 0.25;
    const up = playerPos.y / FLOOR2, unlocked = flags.has('key204');
    rexLamps.forEach(l => { l.intensity = 2.2 * PI_LIGHT * (1 - up); });
    hallLamp.intensity = up * PI_LIGHT * (Math.sin(now * 0.013) * Math.sin(now * 0.0031) > 0.55 ? 0.25 : 1.1);
    roomLamp.intensity = up * 1.4 * PI_LIGHT;
    doorBlock.x1 = unlocked ? 999 : -3.2; doorBlock.x2 = unlocked ? 999 : -1.8;
    door.rotation.y += ((unlocked ? -1.6 : 0) - door.rotation.y) * 0.08;
  }

  // Case loading
  const elias = makeCharacter(0x231d2b, 'none', 0xc2a080, LOOKS.dermot); elias.position.set(-1, 0, 29.2);
  const clara = makeCharacter(0x6a4750, 'hair', 0xd0b090, LOOKS.nell); clara.position.set(-11, 0, 29.7);
  elias.rotation.y = clara.rotation.y = Math.PI;
  scene.add(elias, clara);
  /* Shadow placement
     A short down-ray finds the actual supporting face. For the cast shadow,
     a second ray continues past the top of the caster towards the first
     receiving surface. A light-space mask supplies the outline between them.
     All registered receivers here are horizontal planes or box tops. */
  function solidShadows(group) {
    group.traverse(o => {
      if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent)
        o.castShadow = o.receiveShadow = true;
    });
  }
  [cab, roomDoor, doorPanel, phoneG, carGroup, ...parkedCars, regGroup, pianoG,
    southWall, looseBrick, barCeiling].forEach(solidShadows);
  southWall.castShadow = southWall.receiveShadow = true;
  barCeiling.castShadow = barCeiling.receiveShadow = true;
  shadowWalls.push(roomDoor, doorPanel, southWall, phoneBody);
  // Cache static bounds after Pieland has moved to the south side of the avenue.
  scene.updateMatrixWorld(true);
  function syncSurface(m) {
    m.updateWorldMatrix(true, false);
    m.userData.surface.box.setFromObject(m);
  }
  shadowGrounds.forEach(syncSurface);
  const zoneBounds = {};
  for (const m of shadowGrounds) {
    const {zone,box} = m.userData.surface;
    (zoneBounds[zone] ||= new THREE.Box3()).union(box);
  }
  const V3 = THREE.Vector3;
  const down = new V3(0,-1,0), ray = new THREE.Raycaster();
  const rayStart = new V3(), normalMatrix = new THREE.Matrix3(), worldNormal = new V3();
  const intersections = [];
  function firstHit(objects, start, direction, far, topOnly = false) {
    ray.set(start, direction);
    ray.near = 0.0005;
    ray.far = far;
    intersections.length = 0;
    ray.intersectObjects(objects, false, intersections);
    for (const hit of intersections) {
      if (!topOnly) return hit;
      normalMatrix.getNormalMatrix(hit.object.matrixWorld);
      if (worldNormal.copy(hit.face.normal).applyNormalMatrix(normalMatrix).y > 0.99) return hit;
    }
    return null;
  }
  function supportAt(p) {
    // The nearest upward-facing hit wins, even when a road underneath is closer
    // to the logical player origin. A short ray cannot reach a different storey.
    return firstHit(shadowGrounds, rayStart.copy(p).addScaledVector(down,-0.32), down, 0.78, true);
  }

  const zoneLights = {
    street: [sodiumLight, ...streetLamps], bar: barLampLights, pie: [pieLight],
    lobby: rexLamps, diner: dinerLamps, hall: [hallLamp], bedroom: [roomLamp], lift: []
  };
  const lightNames = new Map([
    [sodiumLight,'Sodium lamp'], [moonLight,'Moon'], [pieLight,'Pieland'],
    [hallLamp,'Hall sconce'], [roomLamp,'Room 204'], [stageLight,'Stage'],
    [barLight1,'Bar west'], [barLight2,'Bar east']
  ]);
  for (const [group, name] of [[streetLamps,'Avenue'],[rexLamps,'Lobby'],[dinerLamps,'Diner']])
    group.forEach((l,i) => lightNames.set(l, name + ' ' + (i+1)));

  const towards = new V3(), lampPos = new V3();
  function chooseLight(a, center) {
    let chosen = null, score = 0;
    for (const l of zoneLights[a.zone]) {
      if (!l.visible || l.intensity < 0.01) continue;
      l.getWorldPosition(lampPos);
      const distance = towards.subVectors(lampPos,center).length();
      if (towards.y < 0.05 || (l.distance && distance >= l.distance)) continue;
      const falloff = l.distance ? Math.pow(1 - (distance/l.distance)**4, 2) : 1;
      const power = l.intensity * falloff / Math.max(0.2, Math.pow(distance, l.decay));
      // A small preference for the current lamp prevents jitter on a boundary.
      const weight = power * (l === a.light ? 1.10 : 1);
      if (weight < 0.055 || weight <= score) continue;
      if (firstHit(shadowWalls, center, towards.normalize(), distance - 0.02)) continue;
      score = weight;
      chosen = l;
    }
    // Moonlight has parallel rays. Its position alone is not a point source.
    if (!chosen && a.zone === 'street' && moonLight.visible && moonLight.intensity > 0.01) {
      moonLight.getWorldPosition(lampPos);
      moonLight.target.getWorldPosition(towards);
      towards.subVectors(lampPos,towards).normalize();
      if (!firstHit(shadowWalls,center,towards,60)) chosen = moonLight;
    }
    return chosen;
  }

  // Combine each rigid pose once into a single unlit mask draw. The detective's
  // pose remains usable after his visible group is hidden in first person.
  const maskScene = new THREE.Scene();
  const maskMaterial = new THREE.MeshBasicMaterial({color:0xffffff, side:THREE.DoubleSide,
    toneMapped:false, depthTest:false, depthWrite:false});
  const maskObject = new THREE.Mesh(new THREE.BufferGeometry(),maskMaterial);
  maskObject.frustumCulled = false;
  maskObject.matrixAutoUpdate = false;
  maskScene.add(maskObject);
  const spotView = new THREE.PerspectiveCamera(50,1,0.02,100);
  const parallelView = new THREE.OrthographicCamera(-1,1,1,-1,0.02,100);
  const clearColor = new THREE.Color();
  function poseGeometry(root) {
    const positions = [], indices = [], v = new V3(), rel = new THREE.Matrix4();
    const inverse = root.matrixWorld.clone().invert();
    root.traverse(o => {
      if (!o.visible || !o.isMesh || o.material.transparent || o.name === 'trim') return;
      const geo = o.geometry, pos = geo.attributes.position, base = positions.length / 3;
      rel.multiplyMatrices(inverse, o.matrixWorld);
      for (let i=0; i<pos.count; i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(rel);
        positions.push(v.x,v.y,v.z);
      }
      const ix = geo.index;
      for (let i=0; i<(ix ? ix.count : pos.count); i++) indices.push(base + (ix ? ix.getX(i) : i));
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);
    geo.computeBoundingBox();
    return geo;
  }

  function renderMask(a) {
    const view = a.light.isDirectionalLight ? parallelView : spotView;
    const r = a.bounds.getSize(rayStart).length()*0.52;
    if (view === parallelView) {
      view.position.copy(a.center).addScaledVector(a.direction,-15);
      view.left = view.bottom = -r;
      view.right = view.top = r;
    } else {
      view.position.copy(a.source);
      const d = view.position.distanceTo(a.center);
      view.fov = 2 * Math.asin(Math.min(0.998, r/d)) * THREE.MathUtils.RAD2DEG;
    }
    view.up.set(0,0,-1);
    if (Math.abs(view.up.dot(a.direction)) > 0.96) view.up.set(1,0,0);
    view.lookAt(a.center);
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    a.uniforms.lightVP.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    maskObject.geometry = a.pose;
    maskObject.matrix.copy(a.transform);
    maskObject.matrixWorldNeedsUpdate = true;
    const target = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    renderer.getClearColor(clearColor);
    renderer.setRenderTarget(a.mask);
    renderer.setClearColor(0x000000,1);
    renderer.render(maskScene, view);
    renderer.setRenderTarget(target);
    renderer.setClearColor(clearColor,alpha);
  }

  // Each quad is clipped to a real receiving top face. Hardware depth testing
  // keeps a higher mat, runner or cab floor in front of the surface below it.
  const shadowVertex = `
    varying vec3 wp;
    void main() {
      wp = position;
      gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.);
    }`;
  const shadowFragment = `
    uniform sampler2D silhouette;
    uniform mat4 lightVP;
    uniform vec3 feet;
    uniform vec2 forwardAxis, contactSize, away;
    uniform float strength, reach, texel, contactAlpha;
    uniform vec3 stopPlane;
    varying vec3 wp;
    void main() {
      vec2 d = wp.xz - feet.xz;
      float axial = dot(d,away);
      if (dot(stopPlane,vec3(wp.xz,1.)) < -0.0005) discard;
      vec2 local = vec2(dot(d,vec2(forwardAxis.y,-forwardAxis.x)),dot(d,forwardAxis));
      vec2 p = local / contactSize;
      float contact = contactAlpha * exp(-2.1*dot(p,p));
      float shade = 0.;
      if (strength > 0. && axial < reach) {
        vec4 v = lightVP * vec4(wp,1.);
        vec2 uv = v.xy / max(0.00001,v.w) * 0.5 + 0.5;
        if (v.w > 0. && max(abs(uv.x-0.5),abs(uv.y-0.5)) < 0.499) {
          float blur = texel * (0.65 + 1.8*smoothstep(0.,4.,length(d)));
          float sum = 0.;
          for (int x=-1; x<=1; x++) for (int y=-1; y<=1; y++) {
            sum += texture2D(silhouette, uv + vec2(float(x),float(y))*blur).r;
          }
          shade = strength * sum / 9. * (1.-smoothstep(reach-0.7,reach,axial));
        }
      }
      float a = 1.-(1.-contact)*(1.-shade);
      if (a < 0.003) discard;
      gl_FragColor = vec4(0.003,0.005,0.009,a);
    }`;
  const shadowActors = [];
  function addCaster(target, label, kind = 'person') {
    const pose = poseGeometry(target);
    const size = target === player ? 384 : 192;
    const mask = new THREE.WebGLRenderTarget(size,size,{depthBuffer:false,stencilBuffer:false});
    const car = kind==='car', prone = kind==='prone';
    const uniforms = {
      lightVP:{value:new THREE.Matrix4()}, silhouette:{value:mask.texture},
      texel:{value:1/size}, reach:{value:0}, strength:{value:0}, stopPlane:{value:new V3()},
      feet:{value:new V3()}, away:{value:new THREE.Vector2()},
      forwardAxis:{value:new THREE.Vector2()},
      contactSize:{value:new THREE.Vector2(...(prone ? [0.52,1.50] : car ? [1.45,3.15] : [0.39,0.38]))},
      contactAlpha:{value:car ? 0.8 : prone ? 0.64 : 0.46}
    };
    const mat = new THREE.ShaderMaterial({uniforms, vertexShader:shadowVertex,
      fragmentShader:shadowFragment, depthWrite:false, transparent:true, toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-0.35,polygonOffsetUnits:-1});
    const geo = new THREE.BufferGeometry(), indices = [];
    const pos = new THREE.BufferAttribute(new Float32Array(shadowGrounds.length*12),3);
    pos.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position',pos);
    for (let i=0;i<shadowGrounds.length;i++) {
      const n=i*4;
      indices.push(n,n+1,n+2,n+2,n+1,n+3);
    }
    geo.setIndex(indices);
    const overlay = new THREE.Mesh(geo,mat);
    overlay.frustumCulled = false;
    overlay.visible = false;
    overlay.name = 'Shadow · ' + label;
    overlay.renderOrder = 2;
    lane.add(overlay);
    const a = {target,label,kind,mask,pose,uniforms,overlay, pos,
      bounds:new THREE.Box3(), transform:new THREE.Matrix4(), prior:new THREE.Matrix4(),
      center:new V3(), source:new V3(), direction:new V3(), tip:new V3(),
      hit:null, light:null, zone:'', dirty:true, length:0};
    shadowActors.push(a);
    return a;
  }
  let detective={hit:null};
  function prepareLaneShadows(){
    if(shadowActors.length)return;
    detective = addCaster(player,'Detective');
  addCaster(body,'Mercer','prone');
  for (const [object,label] of [[frankie,'Frankie'],[nell,'Nell'],[dermot,'Dermot'],[elias,'Elias'],[clara,'Clara']])
    addCaster(object,label);
  patrons.forEach((o,i)=>addCaster(o,'Patron ' + (i+1)));
  [carGroup,...parkedCars].forEach((o,i)=>addCaster(o,'Coupe ' + (i+1),'car'));

  }
  const surfaceOrigin = new V3(), axis = new V3(), headPoint = new V3();
  function clipReceivers(a) {
    const {uniforms:u, hit, pos} = a;
    const feet = u.feet.value, size = a.kind === 'car' ? 3.4 : a.kind === 'prone' ? 1.8 : 1.45;
    const xEnd = feet.x + u.away.value.x*u.reach.value;
    const zEnd = feet.z + u.away.value.y*u.reach.value;
    const surface = hit.object.userData.surface;
    let count=0;
    for (const m of shadowGrounds) {
      const {zone,box} = m.userData.surface;
      if (zone !== surface.zone || Math.abs(box.max.y-feet.y) > 0.26) continue;
      const left = Math.max(box.min.x, Math.min(feet.x,xEnd)-size);
      const right = Math.min(box.max.x, Math.max(feet.x,xEnd)+size);
      let front = Math.max(box.min.z, Math.min(feet.z,zEnd)-size);
      let back = Math.min(box.max.z, Math.max(feet.z,zEnd)+size);
      if (a.zone === 'hall') back = Math.min(back,28);
      if (a.zone === 'bedroom') front = Math.max(front,28);
      if (right <= left || back <= front) continue;
      const y = box.max.y;
      pos.setXYZ(count++, left, y, front);
      pos.setXYZ(count++, left, y, back);
      pos.setXYZ(count++, right, y, front);
      pos.setXYZ(count++, right, y, back);
    }
    pos.needsUpdate = true;
    a.overlay.geometry.setDrawRange(0,count*1.5);
  }

  function projectCaster(a) {
    const u = a.uniforms, feet = u.feet.value;
    a.length = 0;
    a.tip.copy(feet);
    u.reach.value = u.strength.value = 0;
    u.stopPlane.value.set(0,0,1);
    u.away.value.set(0,0);
    if (!a.light) return;
    const l = a.light;
    l.getWorldPosition(a.source);
    headPoint.copy(feet).setY(a.bounds.max.y - 0.012);
    if (l.isDirectionalLight) {
      l.target.getWorldPosition(a.direction).sub(a.source).normalize();
      axis.copy(a.direction);
    } else {
      a.direction.subVectors(a.center,a.source).normalize();
      axis.subVectors(headPoint,a.source).normalize();
    }
    const flat = Math.hypot(axis.x,axis.z);
    if (flat > 1e-6) u.away.value.set(axis.x / flat,axis.z / flat);
    // Measure to the crown ray's first ground intersection. A long shallow
    // ray may leave the usable floor before hitting it, so bound its footprint.
    const top = axis.y < -0.001 ? firstHit(shadowGrounds,headPoint,axis,15,true) : null;
    const sameZone = top && top.object.userData.surface.zone === a.hit.object.userData.surface.zone;
    let length = sameZone ? Math.hypot(top.point.x-feet.x,top.point.z-feet.z) :
      flat*(headPoint.y-feet.y)/Math.max(0.001,-axis.y);
    length = Math.min(8,length);
    const extra = a.kind==='car' ? 4.0 : a.kind==='prone' ? 2.0 : 1.65;
    u.reach.value = Math.min(8.8,length+extra);
    axis.set(u.away.value.x,0,u.away.value.y);
    if (axis.lengthSq() > 0) {
      // A wall between the caster and the projected tip stops the footprint.
      const wall = firstHit(shadowWalls,rayStart.copy(feet).setY(feet.y+0.09),axis,u.reach.value);
      if (wall) {
        length = Math.min(length,wall.distance);
        const n = worldNormal.copy(wall.face.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(wall.object.matrixWorld));
        u.stopPlane.value.set(n.x,n.z,-n.x*wall.point.x - n.z*wall.point.z);
      }
      const b=zoneBounds[a.hit.object.userData.surface.zone];
      if (a.zone !== 'street') {
        const z0 = a.zone === 'bedroom' ? 28 : b.min.z, z1 = a.zone === 'hall' ? 28 : b.max.z;
        if (Math.abs(axis.x)>1e-6) length = Math.min(length,((axis.x>0 ? b.max.x : b.min.x)-feet.x)/axis.x);
        if (Math.abs(axis.z)>1e-6) length = Math.min(length,((axis.z>0 ? z1 : z0)-feet.z)/axis.z);
      }
    }
    a.length = Math.max(0,length);
    a.tip.copy(feet).addScaledVector(axis,a.length);
    const landing = supportAt(a.tip);
    if (landing && landing.object.userData.surface.zone === a.hit.object.userData.surface.zone)
      a.tip.y = landing.point.y;
    // Native PCF already darkens solid objects in the alley. Give the
    // first-person detective a stronger silhouette there to compensate.
    u.strength.value = l === moonLight ? 0.34 :
      l === sodiumLight && a.target !== player ? 0.26 : 0.54;
    if (l === hallLamp) u.strength.value *= Math.min(1,l.intensity/(1.1*PI_LIGHT));
    renderMask(a);
  }

  let lastGate = -1, lastDoor = -1, previousCabY = -1, previousPlayerVisible = null;
  let planView = false, showShadows = true;
  function refreshShadows() {
    for (const a of shadowActors) {
      a.light=null;
      a.dirty=true;
      a.overlay.visible=false;
    }
    sodiumLight.shadow.needsUpdate = true;
  }
  function updateContactShadows() {
    if(docks()||sable()){
      const panel=$('shadow-panel');panel.hidden=!labActive||mode!=='play';
      if(!panel.hidden){
        $('sl-state').textContent=sable()?'SABLE':'CALDER';
        $('sl-floor').textContent=$('loc-pill').textContent+' · Y '+playerPos.y.toFixed(2);
        $('sl-source').textContent='Moonlight · Train · Flashlight';
        $('sl-view').textContent=planView?'C · Eye level':'C · Overhead';
        $('sl-compare').textContent=showShadows?'X · Hide layer':'X · Show layer';
      }
      return;
    }
    const roomMoved = Math.abs(lastDoor - door.rotation.y) > 0.0005;
    const gateMoved = Math.abs(lastGate - lanternDoorPivot.rotation.y) > 0.0005;
    const wallsMoved = roomMoved || gateMoved;
    if (wallsMoved) {
      roomDoor.updateWorldMatrix(true,false);
      doorPanel.updateWorldMatrix(true,false);
      lastDoor = door.rotation.y;
      lastGate = lanternDoorPivot.rotation.y;
    }
    const liftMoved = cab.position.y !== previousCabY;
    if (liftMoved) {
      syncSurface(elevatorFloor);
      previousCabY = cab.position.y;
    }
    if (player.visible !== previousPlayerVisible || gateMoved || (mode==='intro' && player.visible)) {
      sodiumLight.shadow.needsUpdate = true;
      previousPlayerVisible = player.visible;
    }
    for (const a of shadowActors) {
      const t = a.target, u = a.uniforms;
      if (!t.visible && t !== player) {
        a.overlay.visible=false;
        a.dirty=true;
        a.hit=a.light=null;
        continue;
      }
      a.overlay.visible = showShadows;
      t.updateWorldMatrix(true,false);
      const moving = !t.matrixWorld.equals(a.prior);
      if (a.light === hallLamp) {
        a.uniforms.strength.value = 0.54 * Math.min(1, hallLamp.intensity/(1.1*PI_LIGHT));
      }
      // Fixed poses keep their maps. A moving player is updated in the same
      // frame as input. During the ride only the platform changes receivers.
      const affected = (roomMoved && (a.zone==='hall' || a.zone==='bedroom')) ||
        (gateMoved && (a.zone==='bar' || (a.zone==='street' && t.position.x>2.5))) ||
        (liftMoved && (t===player || a.zone==='lobby'));
      if (!a.dirty && !moving && !affected) continue;
      surfaceOrigin.setFromMatrixPosition(t.matrixWorld);
      if (a.kind==='prone') {
        a.pose.boundingBox.getCenter(surfaceOrigin).applyMatrix4(t.matrixWorld);
        surfaceOrigin.y = t.position.y;
      }
      const hit = supportAt(surfaceOrigin);
      a.hit = hit;
      if (!hit) { a.overlay.visible=false; a.dirty=true; continue; }
      const surf = hit.object.userData.surface;
      a.zone = surf.zone === 'upstairs' ? (hit.point.z<28 ? 'hall' : 'bedroom') : surf.zone;
      const feet = u.feet.value.copy(hit.point);
      a.transform.copy(t.matrixWorld);
      a.bounds.copy(a.pose.boundingBox).applyMatrix4(a.transform);
      // A rotated local box overestimates the depth of a prone coat. Use
      // the actual lowest vertex for that pose so it rests on the stones.
      if (a.kind==='prone') a.bounds.setFromObject(t,true);
      const dy = feet.y - a.bounds.min.y;
      a.transform.elements[13] += dy;
      // Keep the logical player base separate from the visible step heights.
      if (t !== player && Math.abs(dy) > 0.00001) {
        t.position.y += dy;
        t.updateWorldMatrix(true,false);
      }
      a.bounds.copy(a.pose.boundingBox).applyMatrix4(a.transform);
      a.bounds.getCenter(a.center);
      const m=a.transform.elements, k=a.kind==='prone'?4:8;
      u.forwardAxis.value.set(m[k],m[k+2]).normalize();
      a.light = chooseLight(a,a.center);
      projectCaster(a);
      clipReceivers(a);
      a.prior.copy(t.matrixWorld);
      a.dirty=false;
    }
    if (labActive) updateLab();
  }

  // V opens the inspector. The plan camera never changes the player's aim.
  const overhead = new THREE.OrthographicCamera(-5,5,5,-5,0.04,7);
  overhead.up.set(0,0,-1);
  const markersLab = new THREE.Group();
  scene.add(markersLab);
  markersLab.visible=false;
  function dotLab(color) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.058,12,8),
      new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,fog:false}));
    markersLab.add(m); m.renderOrder=42; return m;
  }
  const originDot = dotLab(0x77e4d0), tipDot = dotLab(0xffb963);
  // The cyan chevron shows the walking direction in the north-up plan.
  const heading = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new V3(-0.11,0,0.43), new V3(0,0,0.59), new V3(0.11,0,0.43)
  ]), new THREE.LineBasicMaterial({color:0x77e4d0,transparent:true,depthWrite:false,depthTest:false,fog:false}));
  heading.renderOrder=43;
  markersLab.add(heading);
  const guide = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3()]),
    new THREE.LineBasicMaterial({color:0xffbf65,transparent:true,opacity:0.68,depthWrite:false,depthTest:false,fog:false}));
  guide.renderOrder = 41; guide.frustumCulled = false;
  markersLab.add(guide);
  $('sl-view').onclick = () => { planView = !planView; };
  $('sl-compare').onclick = () => { showShadows = !showShadows; };
  function updateLab() {
    const panel = $('shadow-panel'), a = detective;
    panel.hidden = !labActive || (mode !== 'play' && mode !== 'ride');
    markersLab.visible = !panel.hidden && !!a.hit && showShadows;
    if (panel.hidden) return;
    const floor = a.hit?.object.userData.surface;
    $('sl-state').textContent = showShadows ? 'LIVE' : 'BASE';
    $('sl-floor').textContent = floor ? floor.label + ' · Y ' + (Math.round(a.hit.point.y*1000)/1000).toFixed(3) : 'No surface';
    $('sl-source').textContent = !showShadows ? 'Native shadows only' :
       a.light && floor ? lightNames.get(a.light) + ' · ' + a.length.toFixed(2) + ' m' : 'Contact only';
    $('sl-view').textContent = planView ? 'C · Eye level' : 'C · Overhead';
    $('sl-compare').textContent = showShadows ? 'X · Hide layer' : 'X · Show layer';
    if (!markersLab.visible) return;
    originDot.position.copy(a.hit.point); originDot.position.y+=0.035;
    heading.visible = planView;
    heading.position.copy(originDot.position);
    heading.rotation.y = yaw;
    tipDot.position.copy(a.tip); tipDot.position.y+=0.035;
    guide.visible = tipDot.visible = !!a.light && a.length>0.05;
    guide.geometry.attributes.position.setXYZ(0,...originDot.position).setXYZ(1,...tipDot.position);
    guide.geometry.attributes.position.needsUpdate = true;
  }
  function drawInvestigation() {
    if (!labActive || !planView || (mode!=='play' && mode!=='ride')) {
      renderWeather();
      return;
    }
    const r = 5.6, w = r*camera.aspect;
    overhead.left=-w; overhead.right=w; overhead.bottom=-r; overhead.top=r;
    overhead.updateProjectionMatrix();
    overhead.position.copy(playerPos); overhead.position.y+=2.68;
    overhead.lookAt(playerPos);
    // Only the plan view displays the first-person model. Keep it out of
    // cached light maps, and keep the logical lift height independent.
    const wasVisible = player.visible, savedY = playerPos.y;
    player.visible = true;
    if (!sable()&&!docks()&&detective.hit) playerPos.y = detective.transform.elements[13];
    player.traverse(o=>{if (o.isMesh) o.castShadow = false;});
    drawRainField();
    rainUniforms.uMirrorAmount.value=0;
    streaks.visible=spray.visible=false;
    try { renderer.render(scene,overhead); }
    finally {
      player.traverse(o=>{if (o.isMesh) o.castShadow = true;});
      streaks.visible=spray.visible=true;
      player.visible = wasVisible;
      playerPos.y = savedY;
    }
  }

  // The weather clock advances even without input. Each instanced drop owns a
  // touchdown in world space. Streak, spray and height field share that event.
  let weatherTime=0, flashTime=-100, detail=isTouch?1:2;
  const wetCenter = new THREE.Vector2();
  const wetSpan=21;
  const rippleRT = new THREE.WebGLRenderTarget(1024,1024,{depthBuffer:false});
  const mirrorRT = new THREE.WebGLRenderTarget(1,1,{type:THREE.UnsignedByteType});
  const mirrorVP=new THREE.Matrix4();
  const rainUniforms = {
    uTime:cloudUniforms.uTime, uFlash:cloudUniforms.uFlash,
    uWetCenter:{value:wetCenter},uWetSpan:{value:wetSpan},uLamp:{value:sodiumLight.position},
    uRings:{value:rippleRT.texture},uReflection:{value:mirrorRT.texture},uMirrorVP:{value:mirrorVP},
    uMirrorAmount:{value:0},uTrainX:{value:0},uTorch:{value:flashlight.position},
    uBeam:{value:new THREE.Vector3()},uView:{value:camera.position}
  };
  const sheetScene=new THREE.Scene(), fxCam=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  const landing=[], properties=[];
  // Compute once, after moving the diner and registering all floor meshes.
  // Roofs, the elevated tracks, the door canopy and solid parked props are dry.
  const covered = (x,z) => roomAt(x,z) || inPie(x,z) ||
    (z>19.02 && z<23.98) || (x>6.17 && x<7.7 && z>-3.76 && z< -1.24) ||
    (Math.abs(x)>7.54 && z>-11.55 && z<9.6) ||
    colliders.some(c=>x>c.x1-.05 && x<c.x2+.05 && z>c.z1-.05 && z<c.z2+.05);
  const landingPoint=new THREE.Vector3();
  const fallRandom=(()=>{let state=51777;return ()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);})();
  function seedLane(){
  for(let i=0; i<33000; ++i){
    const x=(fallRandom()-.5)*76,z=(fallRandom()-.5)*63;
    if(covered(x,z) || (x-3.4)**2+(z-.6)**2 < .086)continue;
    const hit=supportAt(landingPoint.set(x,0,z));
    if(!hit || hit.object.userData.surface.zone!=='street') continue;
    landing.push(x,hit.point.y,z);
    properties.push(fallRandom(),1.42+1.63*fallRandom(),12.6+6.4*fallRandom(),.32+.68*fallRandom());
  }
  }
  let dropCount=landing.length/3;
  let dropXYZ=new Float32Array(landing), dropSeed=new Float32Array(properties);
  const dropFunctions=`
    attribute vec3 landing;
    attribute vec4 params;
    uniform float uTime, uWetSpan, uFlash, uTrainX;
    uniform vec2 uWetCenter;
    uniform vec3 uLamp,uBeam,uTorch,uView;
    varying vec2 st;
    varying vec3 tint;
    float random1(float n){return fract(sin(n)*43758.5453);}
    float ageOfDrop() { return mod(uTime+params.x*params.y,params.y); }
    float phase() {return floor(uTime/params.y+params.x);}
    float powerOfDrop(){return params.w*(.62+.38*random1(phase()+params.x*71.));}
    vec3 illumination(vec3 p){
      vec3 d = p-uLamp;
      vec3 q=p-uTorch;
      float beam=smoothstep(.87,.98,dot(normalize(q),uBeam));
      float head=length(p-vec3(uTrainX+5.,6.8,20.));
      return vec3(.31,.49,.74)*(1.+uFlash*3.)+
        vec3(1.,.55,.15)*(6.2/(.9+dot(d,d)*.39))+
        vec3(1.,.82,.58)*(beam*4.8/(1.+.24*dot(q,q))+.9/(1.+head*.44));
    }
  `;
  const dropFragment=`
    varying vec2 st;
    varying vec3 tint;
    void main(){
      float fade=1.-smoothstep(.06,.5,abs(st.x));
      fade*=1.-smoothstep(.08,.5,abs(st.y));
      gl_FragColor=vec4(tint,fade);
      #include <colorspace_fragment>
    }`;
  function drops(name,vertex,fragment,target,instances=1) {
    const geom=new THREE.InstancedBufferGeometry();
    const quad=new THREE.PlaneGeometry(1,1);
    geom.setIndex(quad.index);
    geom.setAttribute('position',quad.attributes.position);
    geom.setAttribute('landing',new THREE.InstancedBufferAttribute(dropXYZ,3,false,instances));
    geom.setAttribute('params',new THREE.InstancedBufferAttribute(dropSeed,4,false,instances));
    geom.instanceCount=dropCount*instances;
    const sheet=target===sheetScene;
    const mat=new THREE.ShaderMaterial({uniforms:rainUniforms,vertexShader:dropFunctions+vertex,
      fragmentShader:fragment,transparent:true,depthTest:!sheet,depthWrite:false,
      blending:THREE.AdditiveBlending,premultipliedAlpha:sheet,side:THREE.DoubleSide});
    mat.forceSinglePass=true;
    const mesh=new THREE.Mesh(geom,mat);
    mesh.frustumCulled=false;
    mesh.renderOrder=4;mesh.name=name;
    target.add(mesh); return mesh;
  }
  const streaks=drops('Rain · streaks',`
    void main(){
      st=position.xy;
      float h=(params.y-ageOfDrop())*params.z;
      vec3 wind=vec3(-.043-.017*sin(uTime*.87+landing.z*.12),1.,.013);
      vec3 p=landing+wind*h;
      vec4 eye=viewMatrix*vec4(p,1.);
      float dist=-eye.z;
      if(dist<.18 || dist>35. || h>24.){gl_Position=vec4(2.);return;}
      vec3 dir=mat3(viewMatrix)*wind;
      vec2 right=normalize(vec2(dir.y,-dir.x)+vec2(.0001));
      eye.xyz+=dir*st.y*min(2.*h,.086+.17*params.w);
      eye.xy+=right*st.x*(.009+.0023*dist);
      tint=illumination(p)*(.049+.131*params.w)*smoothstep(.18,1.85,dist)*(1.-smoothstep(13.,35.,dist));
      gl_Position=projectionMatrix*eye;
    }`,dropFragment,scene);
  // Three short ballistic arcs per splash. Changing the seed on each cycle
  // varies the jet height, direction and ring energy without moving the hit.
  const spray=drops('Rain · crown spray',`
    void main(){
      st=position.xy;
      float t=ageOfDrop(),d=distance(uView,landing);
      gl_Position=vec4(2.,2.,2.,1.);
      if(t>.38 || d>12.5)return;
      float f=float(gl_InstanceID%3);
      float r=random1(params.x*182.+phase()*17.+f*3.14);
      float a=6.283185*(params.x+.09*phase()+f*.33+r*.08);
      float energy=powerOfDrop();
      float speed=(.64+r*1.12)*(.5+.66*energy);
      float height=t*(speed-4.905*t);
      if(height<0.)return;
      vec3 vel=vec3(cos(a)*(.18+.48*r),speed-9.81*t,sin(a)*(.18+.48*r));
      vec3 p=landing+vec3(vel.x*t,height+.007,vel.z*t);
      vec4 eye=viewMatrix*vec4(p,1.);
      vec3 motion=mat3(viewMatrix)*vel;
      float width=.009+.008*energy+.00155*d;
      vec2 axis=normalize(motion.xy+vec2(.0001));
      eye.xy+=axis*st.y*(width+.03*length(motion.xy))+vec2(-axis.y,axis.x)*st.x*width;
      tint=illumination(p)*(.27+.68*energy)*(1.-smoothstep(.04,.33,t))*(1.-smoothstep(5.,12.5,d));
      gl_Position=projectionMatrix*eye;
    }`,dropFragment,scene,3);
  // Splash wave slopes are stored as positive and negative x/z components.
  // Additive blending superposes overlapping waves without a float requirement.
  const waves=drops('Rain · ripple field',`
    varying vec3 wave;
    void main(){
      float t=ageOfDrop();
      vec2 xz=landing.xz-uWetCenter;
      gl_Position=vec4(2.,2.,2.,1.);
      if(t>.96 || max(abs(xz.x),abs(xz.y))>uWetSpan*.5+.42)return;
      float energy=powerOfDrop();
      float radius=(.205+.21*energy)*sqrt(t+.003);
      wave=vec3(radius,t,energy);
      st=position.xy*2.*(radius+.05);
      gl_Position=vec4((xz+st)*(2./uWetSpan),0.,1.);
    }`,`
    varying vec2 st;
    varying vec3 wave;
    void main(){
      float d=length(st);
      float delta=d-wave.x;
      float width=.012+wave.y*.010;
      float front=exp(-pow(abs(delta)/width,2.))-.7*exp(-pow(abs(delta+.022)/width,2.));
      float echo=.47*exp(-pow(abs(delta+.065)/width,2.))-.32*exp(-pow(abs(delta+.088)/width,2.));
      float k=(front+echo)*wave.z*(1.-smoothstep(.04,.94,wave.y));
      vec2 slope=k*st/max(d,.001);
      gl_FragColor=vec4(max(slope,vec2(0.)),max(-slope,vec2(0.)));
    }`,sheetScene);
  // Only upload the near field when the player moves two metres. Keep a
  // guard band wider than that stride, including the ripple field corners.
  // The seeds remain identical to the full set of falling streaks.
  // Only nearby impacts reach the crown and ripple shaders.
  const nearXYZ=new Float32Array(12000*3),nearParams=new Float32Array(12000*4);
  // A moving patch of instanced rain keeps work independent of the city's area.
  let sableDrops=null;
  function rain4(x,z){
    if(!sableDrops)sableDrops=[new Float32Array(18000*3),new Float32Array(18000*4)];
    [dropXYZ,dropSeed]=sableDrops;
    let n=0;
    // Regenerate from integer world cells, so crossing a patch boundary
    // preserves the phase and position of every nearby streak.
    for(let i=Math.floor(x)-27;i<Math.floor(x)+27;i++)for(let j=Math.floor(z)-27;j<Math.floor(z)+27;j++){
      let seed=Math.imul(i,73856093)^Math.imul(j,19349663);
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let k=0;k<6;k++){
      const u=i+random(),v=j+random();
      if(case4Rooms.some(b=>u>b.x1-.72&&u<b.x2+.72&&v>b.z1-.51&&v<b.z2+.51))continue;
      dropXYZ[n*3]=u;dropXYZ[n*3+1]=Math.abs(v)<17.5&&Math.abs(u)>6&&Math.abs(u+105)>3&&Math.abs(u-76)>5?-.85:.02;dropXYZ[n*3+2]=v;
      dropSeed[n*4]=random();dropSeed[n*4+1]=1.42+1.63*random();dropSeed[n*4+2]=12.6+6.4*random();dropSeed[n*4+3]=.32+.68*random();n++;
      }
    }
    dropCount=n;
    const g=streaks.geometry;
    if(g.getAttribute('landing').array!==dropXYZ){
      g.setAttribute('landing',new THREE.InstancedBufferAttribute(dropXYZ,3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('params',new THREE.InstancedBufferAttribute(dropSeed,4).setUsage(THREE.DynamicDrawUsage));
      delete g._maxInstanceCount;
    }
    g.instanceCount=n;g.getAttribute('landing').needsUpdate=g.getAttribute('params').needsUpdate=true;
    nearX=nearZ=Infinity;
  }
  let laneRain,quayRain,rainX=Infinity,rainZ=Infinity;
  function switchRain(on){
    if(sable()){rainX=rainZ=Infinity;return}
    if(!on&&!laneRain){seedLane();laneRain=[new Float32Array(landing),new Float32Array(properties)];landing.length=properties.length=0;}
    if(on&&!quayRain){
      const coords=[],seeds=[];
      for(let j=0;j<54000;j++){
        const x=fallRandom()*106-53,z=fallRandom()*86-43;
        if(dockRooms.some(b=>x>b.x1-.67&&x<b.x2+.67&&z>b.z1-.4&&z<b.z2+.4))continue;
        coords.push(x,z>=16&&!pierRects.some(([a,b,e])=>x>a&&x<b&&z<e)?-.45:stairY(x,z),z);
        seeds.push(fallRandom(),1.42+1.63*fallRandom(),12.6+6.4*fallRandom(),.32+.68*fallRandom());
      }
      quayRain=[new Float32Array(coords),new Float32Array(seeds)];
    }
    [dropXYZ,dropSeed]=on?quayRain:laneRain;
    dropCount=dropXYZ.length/3;nearX=nearZ=Infinity;
    const g=streaks.geometry;
    g.setAttribute('landing',new THREE.InstancedBufferAttribute(dropXYZ,3));
    g.setAttribute('params',new THREE.InstancedBufferAttribute(dropSeed,4));
    g.instanceCount=dropCount;delete g._maxInstanceCount;
  }
  const localDrops=[waves.geometry,spray.geometry];
  for(const g of localDrops){
    const repeat=g===spray.geometry?3:1;
    g.setAttribute('landing',new THREE.InstancedBufferAttribute(nearXYZ,3,false,repeat).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('params',new THREE.InstancedBufferAttribute(nearParams,4,false,repeat).setUsage(THREE.DynamicDrawUsage));
  }
  let nearX=Infinity, nearZ=Infinity;
  function refreshDrops(x,z){
    if(Math.abs(x-nearX)<2 && Math.abs(z-nearZ)<2)return;
    nearX=x; nearZ=z;
    let n=0;
    for(let i=0;i<dropCount&&n<nearXYZ.length/3;i++){
      const p=3*i;
      if(Math.abs(dropXYZ[p]-x)>14.6 || Math.abs(dropXYZ[p+2]-z)>14.6)continue;
      for(let j=0;j<3;j++)nearXYZ[3*n+j]=dropXYZ[p+j];
      for(let j=0;j<4;j++)nearParams[4*n+j]=dropSeed[4*i+j];
      n++;
    }
    for(const g of localDrops){
      g.instanceCount=n*(g===spray.geometry?3:1);
      for(const key of ['landing','params']){
        const attr=g.getAttribute(key);
        attr.clearUpdateRanges();
        if(n)attr.addUpdateRange(0,n*attr.itemSize);
        attr.needsUpdate=true;
      }
    }
  }
  function updateWeather(dt){
    if(sable()&&(Math.abs(camera.position.x-rainX)>6||Math.abs(camera.position.z-rainZ)>6))rain4(rainX=camera.position.x,rainZ=camera.position.z);
    refreshDrops(camera.position.x,camera.position.z);
    weatherTime+=dt;
    cloudUniforms.uTime.value=weatherTime;
    const age=weatherTime-flashTime;
    const flash=Math.exp(-age*6.5)*(.72+.28*Math.cos(age*35.));
    cloudUniforms.uFlash.value=flash;
    lightningLight.intensity=age>=0?2.5*flash:0;
    $('lightning-flash').style.opacity=age>=0?String(Math.max(0,Math.min(.14,.12*flash))):'0';
    rainUniforms.uTrainX.value=trainGroup.position.x;
    rainUniforms.uBeam.value.subVectors(flashlight.target.position,flashlight.position).normalize();
    const step=wetSpan/rippleRT.width;
    wetCenter.set(Math.round(camera.position.x/step)*step,Math.round(camera.position.z/step)*step);
  }
  const sheetClear=new THREE.Color();
  function drawRainField(){
    const alpha=renderer.getClearAlpha();
    renderer.getClearColor(sheetClear);
    renderer.setClearColor(0x000000,0);
    renderer.setRenderTarget(rippleRT);
    renderer.render(sheetScene,fxCam);
    renderer.setRenderTarget(null);
    renderer.setClearColor(sheetClear,alpha);
  }

  // Keep the original receiveShadow materials, UVs and bump maps. Pools
  // and animated wave normals now live on the actual surfaces, at any height.
  const waterPreamble=`
    varying vec3 wetWorld;
    uniform vec2 uWetCenter;
    uniform float uWetSpan, uMirrorAmount,uTime,uFlash;
    uniform mat4 uMirrorVP;
    uniform sampler2D uReflection, uRings;
  // Project the Lantern's west light through the four real window panes
  // and the transom. Use the same aperture for fog and wet cobbles.
  float lanternWindow(vec3 p){
    if(p.x>=7.6 || p.x<.5 || p.y>2.6 || p.z< -3.9 || p.z>3.9)return 0.;
    vec3 bulb=vec3(14.8,2.45,.8);
    vec2 glass=bulb.zy+(p.zy-bulb.zy)*(7.2/(bulb.x-p.x))-vec2(.32,1.8);
    float distanceOut=7.6-p.x;
    float penumbra=.018+.014*distanceOut;
    vec2 jamb=vec2(1.54,.744)-abs(glass);
    float mullion=min(abs(glass.y),abs(mod(glass.x+.39,.78)-.39))-.029;
    float aperture=smoothstep(-penumbra,penumbra,min(mullion,min(jamb.x,jamb.y)));
    return aperture*(1.-smoothstep(2.,7.1,distanceOut))/(1.+.15*distanceOut*distanceOut);
  }

    float wetHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    float wetNoise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(wetHash(i),wetHash(i+vec2(1,0)),f.x),
                 mix(wetHash(i+vec2(0,1)),wetHash(i+1.),f.x),f.y);
    }
    float basin(vec2 p,vec3 patchPos){
      vec2 d=(p-patchPos.xy)*vec2(.89,1.42)/patchPos.z;
      return 1.-dot(d,d);
    }
  `;
  const waterSetup=`
    vec2 xzWet=wetWorld.xz;
    vec2 field=(xzWet-uWetCenter)/uWetSpan;
    vec4 wavesTex=texture2D(uRings,field+.5);
    vec2 slope=(wavesTex.xy-wavesTex.zw)*(1.-smoothstep(.40,.495,max(abs(field.x),abs(field.y))));
    float crest=length(slope);
    float shallows=max(max(basin(xzWet,vec3(-1.8,2.2,2.2)),basin(xzWet,vec3(2.4,-4.4,1.8))),
                      max(basin(xzWet,vec3(-3.8,-1.6,1.5)),basin(xzWet,vec3(1.2,6.8,2.0))));
    shallows=max(shallows,max(basin(xzWet,vec3(.5,-18.5,3.2)),max(basin(xzWet,vec3(-7.2,18.,2.8)),basin(xzWet,vec3(10.,-21.,2.9)))));
    float wetCoarse=wetNoise(xzWet*1.7);
    float wetFine=wetNoise(xzWet*16.);
    float contour=.61*(wetCoarse-.5)+.28*(wetNoise(xzWet*5.5)-.5)+.16*(wetFine-.5);
    float pool=smoothstep(.04,.21,max(shallows*.88,wetNoise(xzWet*.43)-.88)+contour);
    vec2 grainWet=vec2(wetFine,wetNoise(xzWet.yx*12.7))-.5;
    vec2 dimples=grainWet*mix(.095,.016,pool)+slope*.23;
    diffuseColor.rgb*=mix(.96,.52,pool);
    roughnessFactor=mix(.33,.155,pool)+.032*wetFine;
  `;
  const waterOutput=`
    vec3 viewWet=normalize(cameraPosition-wetWorld);
    float grazing=pow(1.-clamp(viewWet.y,.0,1.),3.);
    vec4 reflectedPos=uMirrorVP*vec4(wetWorld,1.);
    vec2 refUV=reflectedPos.xy/max(reflectedPos.w,.001)*.5+.5;
    refUV+=dimples*vec2(.095,.19);
    vec2 boundsWet=smoothstep(vec2(0.),vec2(.04),min(refUV,1.-refUV));
    float reflectedAmount=boundsWet.x*boundsWet.y*uMirrorAmount;
    vec2 blur=vec2(.0018,.0046)*(1.-.67*pool+grazing);
    vec3 reflectedColor=texture2D(uReflection,refUV).rgb*.32;
    reflectedColor+=.17*(texture2D(uReflection,refUV+blur).rgb+texture2D(uReflection,refUV-blur).rgb
                         +texture2D(uReflection,refUV+vec2(blur.x,-blur.y)).rgb
                         +texture2D(uReflection,refUV+vec2(-blur.x,blur.y)).rgb);
    outgoingLight+=vec3(.09,.037,.008)*lanternWindow(wetWorld);
    float waterF=mix(.044,.33,pool)+grazing*.36;
    vec3 skyWet=vec3(.014,.026,.046)*(.46+grazing+uFlash*2.);
    outgoingLight+=waterF*(skyWet+reflectedColor*reflectedAmount);
    // Short bright crests remain legible on a dark road without a reflection.
    outgoingLight+=vec3(.55,.77,1.)*(.055+.081*pool+.048*grazing)*crest*(1.+uFlash);
  `;
  function wetSurface(material,river=false){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,rainUniforms);
      shader.vertexShader='varying vec3 wetWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n wetWorld=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader=waterPreamble+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+waterSetup+(river?`
 pool=1.;roughnessFactor=.14;dimples+=vec2(sin(xzWet.x*3.+xzWet.y+uTime*1.6),cos(xzWet.y*6.+wetCoarse*3.-uTime*2.))*.12;`:''))
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          normal=normalize(mix(normal,mat3(viewMatrix)*vec3(0.,1.,0.),pool*.84)
                       +mat3(viewMatrix)*vec3(dimples.x,0.,dimples.y));`)
        .replace('#include <opaque_fragment>',waterOutput+'\n#include <opaque_fragment>');
    };
    material.customProgramCacheKey=()=>river?'calder-river':'rain-on-paving-v4';
  }
  southWalkway.material=southWalkway.material.clone();
  [groundMat,asphaltMat,southWalkway.material,farGround.material].forEach(wetSurface);
  const mirrorEye=new THREE.PerspectiveCamera(), mirrorDir=new THREE.Vector3();
  mirrorEye.layers.set(2);
  const dryExclusions=new Set(shadowGrounds);
  // Separate visibility layer avoids sampling a render target while writing it.
  scene.traverse(o=>{
    if(o.isLight && !o.castShadow) o.layers.enable(2);
    if(!o.isMesh || dryExclusions.has(o) || o.material?.isShaderMaterial ||
       o.material?.isShadowMaterial || o.material?.depthTest===false) return;
    if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if(o.geometry.boundingSphere.radius>.29 || o.material?.isMeshBasicMaterial || o.isInstancedMesh)
      o.layers.enable(2);
  });
  function reflectStreet(){
    const pos=camera.position;
    rainUniforms.uMirrorAmount.value=0;
    if(!detail || pos.y<=.05)return;
    // Preserve visible wet pavement in an open doorway. Fade the expensive
    // reflected view away only after crossing the threshold.
    let reflection=1;
    if((sable()||docks())&&roomAt(pos.x,pos.z))return;
    if(!sable()&&!docks()&&(roomAt(pos.x,pos.z) || inPie(pos.x,pos.z))){
      const depth=pos.z<3?pos.x-7.6:pos.z-(pos.x>5?31.5:24.);
      reflection=1-curve(depth/2.3);
      if(reflection<.001)return;
    }
    camera.getWorldDirection(mirrorDir);
    if(mirrorDir.y>Math.sin(camera.fov*Math.PI/360))return;
    mirrorEye.position.copy(pos); mirrorEye.position.y*=-1;
    mirrorDir.y*=-1;
    mirrorEye.up.copy(camera.up).applyQuaternion(camera.quaternion);
    mirrorEye.up.y*=-1;
    mirrorEye.lookAt(mirrorDir.add(mirrorEye.position));
    mirrorEye.projectionMatrix.copy(camera.projectionMatrix);
    mirrorEye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirrorEye.updateMatrixWorld();
    mirrorVP.multiplyMatrices(mirrorEye.projectionMatrix,mirrorEye.matrixWorldInverse);
    renderer.setRenderTarget(mirrorRT);
    renderer.render(scene,mirrorEye);
    renderer.setRenderTarget(null);
    rainUniforms.uMirrorAmount.value=reflection;
  }

  // Linear-light render graph. Keep geometry/shadows full resolution and
  // reconstruct the low-resolution participating media with a depth filter.
  const hdrType=renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType;
  const worldRT=new THREE.WebGLRenderTarget(1,1,{type:hdrType});
  worldRT.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  const mistRT=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:hdrType});
  const glowRT=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:hdrType});
  const scatterBytes=new Uint8Array(48**3);
  for(let i=0;i<scatterBytes.length;i++)scatterBytes[i]=Math.floor(fallRandom()*256);
  const turbulence=new THREE.Data3DTexture(scatterBytes,48,48,48);
  turbulence.format=THREE.RedFormat;
  turbulence.minFilter=turbulence.magFilter=THREE.LinearFilter;
  turbulence.wrapR=turbulence.wrapS=turbulence.wrapT=THREE.RepeatWrapping;
  turbulence.needsUpdate=true;
  const effects={
    ...rainUniforms,
    uDepth:{value:worldRT.depthTexture},uWorld:{value:worldRT.texture},
    uHaze:{value:mistRT.texture},uBloom:{value:glowRT.texture},
    invProj:{value:camera.projectionMatrixInverse},eyeWorld:{value:camera.matrixWorld},
    planes:{value:new THREE.Vector2(camera.near,camera.far)},
    volumeNoise:{value:turbulence},steps:{value:40},
    vents:{value:steamGrates.map(([x,z])=>new THREE.Vector2(x,z))},
    lampShadow:{value:null},torchShadow:{value:null},
    railShadowA:{value:null},railShadowB:{value:null},
    toTorch:{value:flashlight.shadow.matrix},toRailA:{value:trainLights[0].shadow.matrix},
    toRailB:{value:trainLights[1].shadow.matrix},
    railA:{value:new THREE.Vector3()},railB:{value:new THREE.Vector3()},railPower:{value:0},
    fogSize:{value:new THREE.Vector2()},pixel:{value:new THREE.Vector2()},
    glowSize:{value:new THREE.Vector2()}
  };
  const fullQuad=new THREE.PlaneGeometry(2,2);
  function screen(name,fragmentShader){
    const mat=new THREE.ShaderMaterial({name,uniforms:effects,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader});
    const obj=new THREE.Mesh(fullQuad,mat);
    obj.frustumCulled=false;
    return obj;
  }
  const mistPass=screen('Harrow · Scattering',`  varying vec2 vUv;
  uniform sampler2D uDepth;
  uniform highp sampler3D volumeNoise;
  uniform highp samplerCubeShadow lampShadow;
  uniform highp sampler2DShadow torchShadow, railShadowA, railShadowB;
  uniform mat4 invProj, eyeWorld, toTorch, toRailA, toRailB;
  uniform vec3 uView,uLamp,uTorch,railA,railB;
  uniform vec2 planes;
  uniform vec2 vents[4];
  uniform float uTime,uFlash,railPower,steps;
  const vec3 tungsten=vec3(1.,.445,.128);
  const vec3 pearl=vec3(1.,.803,.495);
  // Project the Lantern's west light through the four real window panes
  // and the transom. Use the same aperture for fog and wet cobbles.
  float lanternWindow(vec3 p){
    if(p.x>=7.6 || p.x<.5 || p.y>2.6 || p.z< -3.9 || p.z>3.9)return 0.;
    vec3 bulb=vec3(14.8,2.45,.8);
    vec2 glass=bulb.zy+(p.zy-bulb.zy)*(7.2/(bulb.x-p.x))-vec2(.32,1.8);
    float distanceOut=7.6-p.x;
    float penumbra=.018+.014*distanceOut;
    vec2 jamb=vec2(1.54,.744)-abs(glass);
    float mullion=min(abs(glass.y),abs(mod(glass.x+.39,.78)-.39))-.029;
    float aperture=smoothstep(-penumbra,penumbra,min(mullion,min(jamb.x,jamb.y)));
    return aperture*(1.-smoothstep(2.,7.1,distanceOut))/(1.+.15*distanceOut*distanceOut);
  }

  float radius2(vec3 q){return dot(q,q);}
  float jitter(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  float lampVisible(vec3 q){
    vec3 a=abs(q);
    float z=max(a.x,max(a.y,a.z));
    if(z<.402)return 1.;
    float depth=26.*(z-.4)/(z*25.6);
    return texture(lampShadow,vec4(q,depth-.0007));
  }
  float coneLight(highp sampler2DShadow shadowTex,vec4 h){
    if(h.w<=.09)return 0.;
    vec3 c=h.xyz/h.w;
    vec2 v=c.xy-.5;
    float radius=dot(v,v);
    if(radius>.25 || c.z>1. || c.z<0.)return 0.;
    float shade=texture(shadowTex,vec3(c.xy,c.z-.00048));
    return (1.-smoothstep(.045,.249,radius))*shade;
  }
  float fogNoise(vec3 p){return texture(volumeNoise,p/48.).r;}
  // Light from a shaded fixture. The narrow lobe directly below the cap
  // widens continuously and gives way to scattered fill near the cobbles.
  float shadeBeam(vec3 q,vec3 dir){
    float r2=radius2(q);
    float axial=-q.y*inversesqrt(r2+.001);
    float lobe=.031+.969*smoothstep(.719,.964,axial);
    float phase=max(0.,-dot(q,dir)*inversesqrt(r2+.001));
    float scatter=.66+1.82*phase*phase*phase;
    // Thin uprights cast soft scallops in the downward lobe.
    vec2 azimuth=q.xz*inversesqrt(dot(q.xz,q.xz)+.0005);
    float x=azimuth.x;
    float cut=4.*x*x*x-3.*x;
    float cage=1.-.42*smoothstep(.76,.996,cut*cut)*smoothstep(.03,.54,r2);
    return (13.*cage*lobe*scatter/(1.+r2)+.89/(.089+r2))*(1.-smoothstep(28.,91.,r2));
  }
  float inRoom(vec3 p,vec4 roomBounds,float ceiling){
    vec2 b=min(p.xz-roomBounds.xz,roomBounds.yw-p.xz);
    return smoothstep(-.08,.13,min(min(b.x,b.y),ceiling-p.y));
  }
  float grate(vec3 p){
    float h=max(0.,p.y);
    if(h>3.2)return 0.;
    vec2 center=p.xz-vec2(.136*h*h,-.05*h);
    center+=h*.117*vec2(sin(p.z*.6+uTime*1.44-h*2.7),cos(uTime*1.82+p.x-h*2.66));
    float d2=1e3;
    for(int i=0;i<4;i++){
      vec2 d=center-vents[i];
      d2=min(d2,dot(d,d));
    }
    if(d2>3.8)return 0.;
    vec3 jet=p*vec3(2.2,1.28,2.2)-vec3(uTime*.48,uTime*1.65,0.);
    float plume=fogNoise(jet);
    plume=.63*plume+.37*fogNoise(jet*2.57+plume*1.08);
    float w=.178+h*.195+.266*plume;
    return exp(-d2/(w*w))*(1.-smoothstep(.24,3.2,h))*smoothstep(.28,.76,plume);
  }
  void main(){
    float depth=texture2D(uDepth,vUv).r;
    vec3 eye=normalize((invProj*vec4(vUv*2.-1.,1.,1.)).xyz);
    vec3 ray=mat3(eyeWorld)*eye;
    float dist=planes.x*planes.y/(planes.y-depth*(planes.y-planes.x));
    float farEnd=min(49.,dist/max(-eye.z,.001));
    float phase=jitter(gl_FragCoord.xy);
    float stride=farEnd/steps;
    vec3 drift=vec3(-.235,.027,.074)*uTime;
    vec3 sum=vec3(0.);
    float trans=1.;
    for(int i=0;i<40;i++){
      if(float(i)>=steps)break;
      // Quadratic spacing spends more samples near the observer.
      float a=float(i)/steps,b=(float(i)+1.)/steps;
      float start=farEnd*a*(.5+.5*a);
      float ds=stride*(.5+.5*(a+b));
      float t=start+ds*phase;
      vec3 p=uView+t*ray;
      float tavern=inRoom(p,vec4(7.6,18.2,-4.55,2.6),4.2);
      float inside=max(tavern,max(inRoom(p,vec4(-17.,-7.,24.,31.2),4.35),
                  max(inRoom(p,vec4(-6.,4.,24.,31.2),8.6),inRoom(p,vec4(5.,13.,31.5,38.5),4.2))));
      float outside=1.-inside;
      vec3 air=(p+drift)*vec3(.46,.87,.46);
      float billow=fogNoise(air);
      float curl=fogNoise(air*2.72+billow*1.8+vec3(0.,-.19*uTime,0.));
      float density=smoothstep(.245,.76,.64*billow+.36*curl);
      float altitude=max(.0,p.y);
      float lowLayer=exp(-altitude*1.58);
      float steam=grate(p)*outside;
      float smoke=tavern*smoothstep(.25,2.5,p.y);
      float sigma=outside*(.006+.026*density+.113*lowLayer*density*density)
                 +inside*.006+smoke*(.009+.088*density*density)+steam*.76;
      vec3 radiance=vec3(.024,.044,.084)*outside+vec3(.030,.024,.017)*inside;
      radiance+=vec3(.56,.69,1.)*(uFlash*outside*.78+steam*.26);
      vec3 d=p-uLamp;
      if(dot(d,d)<91. && outside>.0){
        float lamp=shadeBeam(d,ray)*lampVisible(d);
        radiance+=tungsten*lamp*outside;
        radiance+=vec3(1.,.48,.139)*lanternWindow(p)*1.22;
      }
      vec3 av=p-vec3(p.x>0.?(p.z>0.?13.18:11.18):(p.z>0.?-15.18:-13.18),5.88,sign(p.z)*14.2);
      if(dot(av,av)<91.)radiance+=vec3(.96,.56,.238)*outside*shadeBeam(av,ray)*.86;
      if(tavern>.0){
        vec3 left=p-vec3(12.2,2.65,-1.8), right=p-vec3(14.8,2.45,.8), stage=p-vec3(16.6,3.1,.45);
        radiance+=tavern*(tungsten*.36/(1.+radius2(left))+tungsten*.27/(1.+radius2(right))
                         +vec3(.77,.18,.047)/(1.+radius2(stage)));
      }
      vec3 neon=p-vec3(7.42,3.55,-2.5);
      radiance+=vec3(.66,.041,.007)*outside*max(0.,1.-dot(neon,neon)/13.)/(.76+dot(neon,neon));
      if(t<18.){
        float torch=coneLight(torchShadow,toTorch*vec4(p,1.));
        radiance+=pearl*(.153*torch/(1.+.124*radius2(p-uTorch)));
      }
      if(railPower>.001 && p.z>2.){
        float warm=coneLight(railShadowA,toRailA*vec4(p,1.));
        float amber=coneLight(railShadowB,toRailB*vec4(p,1.));
        radiance+=railPower*(pearl*warm*6.7/(1.+.092*radius2(p-railA))+
                        tungsten*amber*4.7/(1.+.15*radius2(p-railB)));
      }
      float extinction=exp(-sigma*ds);
      sum+=trans*(1.-extinction)*radiance;
      trans*=extinction;
    }
    gl_FragColor=vec4(sum,trans);
  }
`);
  // Integrate the rotating shaft and cold sea mist only up to the first opaque hit.
  effects.harborRay={value:new THREE.Vector3()};
  effects.isSable={value:false};
  const harborMist=screen('Calder · Sea mist',`
    varying vec2 vUv;
    uniform mat4 invProj,eyeWorld;
    uniform bool isSable;
    uniform vec3 uView,harborRay;
    uniform float uTime,uFlash;
    uniform sampler2D uDepth;
    uniform highp sampler3D volumeNoise;
    uniform int steps;
    void main(){
      float depth=texture2D(uDepth,vUv).r;
      vec4 eye=invProj*vec4(vUv*2.-1.,depth*2.-1.,1.);
      vec3 delta=mat3(eyeWorld)*(eye.xyz/eye.w);
      float stride=min(length(delta),112.)/float(steps);
      vec3 dir=normalize(delta);
      float jitter=fract(dot(gl_FragCoord.xy,vec2(.754877,.56984)));
      vec3 light=vec3(0.);float trans=1.;
      for(int i=0;i<40;i++){
        if(i>=steps)break;
        vec3 p=uView+dir*(float(i)+jitter)*stride;
        vec3 off=p-vec3(43.,13.3,15.);
        float axis=dot(off,harborRay);
        float radius=length(off-harborRay*axis)/max(axis,.1);
        float beam=(1.-smoothstep(.025,.19,radius))*(1.-smoothstep(60.,110.,axis));
        float coast=smoothstep(15.,22.,p.z)*exp(-max(0.,p.y)*.85);
        if(isSable){beam=0.;coast=(1.-smoothstep(10.,25.,abs(p.z)))*exp(-max(0.,p.y)*.85);}
        float noise=texture(volumeNoise,p*vec3(.003,.009,.004)-vec3(uTime*.002,0.,0.)).r;
        float opacity=1.-exp(-stride*coast*.052*noise);
        light+=trans*(vec3(.12,.21,.29)*(1.+uFlash)*opacity+
                 vec3(1.,.84,.51)*stride*.014*beam*(.45+noise));
        trans*=1.-opacity;
      }
      gl_FragColor=vec4(light,trans);
    }`);
  const glowPass=screen('Harrow · Diffusion',`
    varying vec2 vUv;
    uniform sampler2D uWorld;
    uniform vec2 pixel;
    vec3 bright(vec2 offset){
      vec3 c=texture2D(uWorld,vUv+pixel*offset).rgb;
      float peak=max(c.r,max(c.g,c.b));
      return min(c,vec3(5.))*smoothstep(.39,1.12,peak);
    }
    void main(){
      vec3 c=bright(vec2(-1.,-1.))+bright(vec2(1.,-1.))+bright(vec2(-1.,1.))+bright(vec2(1.,1.));
      gl_FragColor=vec4(c*.25,1.);
    }`);
  const finishPass=screen('Harrow · Print',`
    varying vec2 vUv;
    uniform sampler2D uWorld,uHaze,uDepth,uBloom;
    uniform vec2 fogSize,planes,glowSize;
    uniform float uTime;
    float linearZ(vec2 uv){
      float d=texture2D(uDepth,uv).r;
      return min(49.,planes.x*planes.y/(planes.y-d*(planes.y-planes.x)));
    }
    vec4 resolveMist(){
      float d=linearZ(vUv);
      vec4 sum=vec4(0.);
      float weights=0.;
      vec2 p=vUv*fogSize;
      vec2 grid=floor(p)+.5;
      for(int j=-1;j<=1;j++){
        for(int i=-1;i<=1;i++){
          vec2 cell=grid+vec2(i,j);
          vec2 uv=cell/fogSize;
          float diff=abs(linearZ(uv)-d)/(.045+.07*d);
          float spatial=dot(p-cell,p-cell);
          float w=exp(-.95*spatial)/(1.+diff*diff);
          sum+=texture2D(uHaze,uv)*w;
          weights+=w;
        }
      }
      return mix(vec4(0.,0.,0.,1.),sum/max(weights,.00001),smoothstep(.001,.081,weights));
    }
    vec3 spill(){
      vec3 s=texture2D(uBloom,vUv).rgb*.16;
      for(int i=0;i<8;++i){
        float a=float(i)*.785398;
        vec2 offs=vec2(cos(a),sin(a))/glowSize;
        s+=texture2D(uBloom,vUv+offs*1.36).rgb*.067;
        s+=texture2D(uBloom,vUv+offs*3.34).rgb*.038;
      }
      return s;
    }
    void main(){
      vec4 atmosphere=resolveMist();
      vec3 rgb=texture2D(uWorld,vUv).rgb;
      rgb=rgb*atmosphere.a+atmosphere.rgb+spill()*.159;
      // A soft shoulder rolls bright practical lights into the negative.
      rgb*=1.025;
      vec3 over=max(rgb-.52,0.);
      rgb=min(rgb,vec3(.52))+over/(1.+over*2.084);
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(uTime*22.),vec2(.06711056,.00583715))));
      gl_FragColor.rgb+=(grain-.5)*.010;
    }`);
  function resizeWeather(){
    const w=canvas.width,h=canvas.height;
    const resolution=(factor,cap)=>Math.min(factor,cap/Math.max(w,h));
    function scale(target,k){target.setSize(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)));}
    scale(worldRT,detail===0?1/Math.max(w,h):1);
    scale(mistRT,resolution(detail===2 ? .46:.32,detail===2?768:480));
    scale(mirrorRT,resolution(detail===2 ? .44:.27,detail===2?800:480));
    scale(glowRT,resolution(.25,640));
    effects.steps.value=detail===2?40:22;
    effects.fogSize.value.set(mistRT.width,mistRT.height);
    effects.glowSize.value.set(glowRT.width,glowRT.height);
    effects.pixel.value.set(1/w,1/h);
    effects.uDepth.value=worldRT.depthTexture;
    $('sl-haze').textContent='H · '+['Off','Med','High'][detail];
  }
  function changeWeatherDetail(){
    detail=(detail+2)%3;resizeWeather();
    toast(['Haze and reflections off · rain active','Haze and reflections · balanced','Haze and reflections · high'][detail]);
  }
  $('sl-haze').onclick=changeWeatherDetail;
  function renderWeather(){
    drawRainField();
    reflectStreet();
    if(!detail){renderer.render(scene,camera);return;}
    renderer.setRenderTarget(worldRT);
    renderer.render(scene,camera);
    if(docks()||sable()){renderer.setRenderTarget(mistRT);renderer.render(harborMist,fxCam)}else{
    effects.lampShadow.value=sodiumLight.shadow.map.depthTexture;
    effects.torchShadow.value=flashlight.shadow.map.depthTexture;
    effects.railShadowA.value=trainLights[0].shadow.map.depthTexture;
    effects.railShadowB.value=trainLights[1].shadow.map.depthTexture;
    effects.railPower.value=trainLights[0].intensity/trainLights[0].userData.power;
    effects.railA.value.setFromMatrixPosition(trainLights[0].matrixWorld);
    effects.railB.value.setFromMatrixPosition(trainLights[1].matrixWorld);
    renderer.setRenderTarget(mistRT);
    renderer.render(mistPass,fxCam);
    }
    renderer.setRenderTarget(glowRT);
    renderer.render(glowPass,fxCam);
    renderer.setRenderTarget(null);
    renderer.render(finishPass,fxCam);
  }
  const markers = new THREE.Group(); scene.add(markers);

  // Keep the common weather, detective and camera rig outside both districts.
  const lane=new THREE.Group(),port=new THREE.Group(),districtGroups=[lane,lane,port,riverCity];
  const shared=[player,flashlight,flashlight.target,moonLight,lightningHemi,lightningLight,lightningLight.target,lightningRim,cloudPlane,boltGroup,streaks,spray,markers];
  for(const o of [...scene.children])if(!shared.includes(o)&&!o.isAmbientLight&&!o.isHemisphereLight)lane.add(o);
  scene.add(lane,port,riverCity);
  const quay=[],clueMeshes=[],markerMeshes=[];
  const pierRects=[[-36,-24,38],[-10,4,40],[18,32,38],[39,48,19]];
  const stairY=(x,z)=>z<=-26?3:z< -20&&x>=-18&&x<=-12?(-20-z)*.5:0;
  const portName=(x,z)=>z<=-20?'CALDER · STATION':z<16?'CALDER SLIP DOCKS':x< -20?'SKIFF SLIP':x<10?'PIER 7':x<36?'MARROW · DECK':'HARBOR BEACON';
  function buildPort(){
    const T=THREE,rand=Math.random,pi=Math.PI;
    const mat=(color,opts={})=>new T.MeshStandardMaterial({color,...opts});
    const lit=color=>new T.MeshBasicMaterial({color});
    const steel=mat(0x34414a,{metalness:.55,roughness:.38}),oak=mat(0x77452d),gold=mat(0xcd9852,{metalness:.45}),red=mat(0x772d23),stone=mat(0x667077),cream=mat(0xc7c5a4),amber=lit(0xffc376),ice=lit(0xbaffff);
    const cube=new T.BoxGeometry(),batches=new Map();
    const add=(o,x,y,z,g=port)=>{o.position.set(x,y,z);g.add(o);return o};
    const mesh=(geo,m,x,y,z,g)=>add(new T.Mesh(geo,m),x,y,z,g);
    const block=(x1,x2,z1,z2)=>quay.push({x1,x2,z1,z2});
    function box(x,y,z,w,h,d,m,solid=false,rz=0,rx=0){
      const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,0,rz);o.updateMatrix();
      if(!batches.has(m))batches.set(m,[]);
      batches.get(m).push(o.matrix);
      if(solid)block(x-w/2,x+w/2,z-d/2,z+d/2);
    }
    function pipe(x,y,z,r,h,m){const o=mesh(new T.CylinderGeometry(r,r,h,18),m,x,y,z);o.castShadow=true;return o}
    function light(x,y,z,c,i=36,r=14){return add(new T.PointLight(c,i,r,1.55),x,y,z)}
    function sign(str,x,y,z,w,back=false,color='#ffd799'){
      const [cv,c]=makeCanvas(1024,160);
      c.fillStyle='#102128';c.fillRect(0,0,1024,160);c.strokeStyle=c.fillStyle=color;c.lineWidth=5;c.strokeRect(9,9,1006,142);
      c.font='bold 91px Georgia';c.textAlign='center';c.fillText(str,512,111,950);
      const o=mesh(new T.PlaneGeometry(w,w/6.4),new T.MeshBasicMaterial({map:colorTex(cv)}),x,y,z);
      if(back)o.rotation.y=pi;
      return o;
    }
    const [cv,c]=makeCanvas(512,512);
    c.fillStyle='#648e9c';c.fillRect(0,0,512,512);
    for(let i=0;i<800;i++){c.fillStyle='rgba(213,250,255,'+rand()*.52+')';c.fillRect(rand()*512,rand()*512,rand()*2,rand()*95)}
    const wetGlass=mat(0xc8fbff,{map:colorTex(cv,3,2),transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false,roughness:.13});
    const [tiles,tc]=makeCanvas(128,128);tc.fillStyle='#465152';tc.fillRect(0,0,128,128);tc.fillStyle='#9aaba9';tc.fillRect(2,2,124,124);
    const tile=mat(0xffffff,{map:colorTex(tiles,32,20),roughness:.26});
    const paving=mesh(new T.PlaneGeometry(100,56),groundMat,0,-.01,-12);paving.rotation.x=-pi/2;paving.receiveShadow=true;
    box(43,-.25,17,9,.49,4,stone);
    for(const [a,b,end] of [[-50,-36,16],[-24,-10,16],[4,18,16],[32,39,16],[48,50,16],[-36,-24,38],[18,32,38],[39,48,19]])block(a,b,end,45);
    // Station concourse and stairway
    box(0,1.48,-32,100,3,12,wallMat);
    box(0,2.94,-32,40,.12,12,stone);
    block(-50,-18,-26.12,-25.88);block(-12,50,-26.12,-25.88);
    for(const x of [-18,-12]){
      block(x-.1,x+.1,-26,-20);
      box(x,2.45,-23,.11,.12,6.71,gold,false,0,.464);
      for(let j=0;j<=6;j++)box(x,.5+j*.5,-20-j,.08,1,.08,steel);
    }
    for(let j=0;j<24;j++)box(-15,(j+1)/16,-20.125-j*.25,6,(j+1)/8,.25,stone);
    for(const [x,w] of [[-34,32],[19,62]]){
      box(x,4,-26,w,.09,.1,gold);
      for(let k=0;k<w;k+=2)box(x-w/2+k,3.5,-26,.08,1,.08,steel)
    }
    box(-10,4.65,-32.2,5,3.3,.3,oak,true);box(-10,6.35,-31,5,.2,3,steel);
    sign('DISPATCH  •  RADIO',-10,5.6,-32,4);
    sign('CALDER SLIP   /   SOUTHBOUND',-15,5,-35,9);
    light(-10,5,-30,0xffd496);
    for(let x=-48;x<=48;x+=6){box(x,4.8,-37,.2,3.6,.2,steel,true);box(x,6.6,-37,5.8,.1,.22,ice)}
    // Overhead line along the avenue. The open sleepers cast moving stripes.
    for(let x of [-17,-13])box(x,8.8,-3,.22,.44,98,steel);
    for(let z=-40;z<44;z+=1.5)box(-15,8.55,z,5,.15,.25,steel);
    for(let z of [-38,-24,0,18,32])for(let x of [-17.4,-12.6])box(x,3.75,z,.36,9.5,.36,steel,z<=0);
    const express=new T.Group();
    for(const o of trainGroup.children)if(o.isMesh){const v=o.clone();v.castShadow=true;express.add(v)}
    express.rotation.y=-pi/2;add(express,-15,10.45,-48);
    for(const z of [-.9,.9])mesh(cube,ice,5.31,0,z,express).scale.set(.1,.42,.42);
    const sun=add(new T.DirectionalLight(0xa1c8ea,1.45),-10,40,-8);
    sun.castShadow=true;sun.name="Calder moon";Object.assign(sun.shadow.camera,{left:-52,right:52,top:48,bottom:-48,far:110});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.055;
    for(const [x,z] of [[-19,-18],[-19,-5],[11,-19],[11,-3],[0,1],[40,1],[-35,1]]){
      box(x,2.32,z,.15,4.64,.15,steel,true);box(x,4.45,z,.52,.72,.52,amber);
      box(x,4.88,z,.74,.13,.74,steel);box(x,.4,z,.42,.8,.42,steel);
      light(x,4.1,z,0xffbd69,34,13);
    }
    sign('ST. JUDE’S   •   SALT & ANCHOR   •   FREIGHT',-25,2.1,-25.74,9);
    sign('KESTREL   /   PIER 7',-15,7.1,0,5.6,true);
    for(let x of [-17,-13])box(x,7.66,0,.05,1.2,.05,gold);
    const doors=[];
    dockRooms.forEach(({name,x1,x2,z1,z2,door:x,color},i)=>{
      const w=x2-x1,d=z2-z1,mx=(x1+x2)/2,mz=(z1+z2)/2,h=[5,5,4.6,6,3.4][i];
      const m=[stone,wallMat,wetGlass,steel,cream][i],front=i<2?z2:z1,dir=i<2?1:-1;
      box(mx,.005,mz,w,.05,d,[tile,woodFloorMat,tile,stone,woodFloorMat][i]);
      if(i!==2)box(mx,h,mz,w+.25,.22,d+.25,steel);
      for(const a of [x1,x2])box(a,h/2,mz,.22,h,d,m,true);
      for(const z of [z1,z2]){
        const gap=z===front?x:i===2?-6:i===3?25:null;
        if(gap===null)box(mx,h/2,z,w,h,.24,m,true);
        else{
          for(const [a,b] of [[x1,gap-1.6],[gap+1.6,x2]])box((a+b)/2,h/2,z,b-a,h,.24,m,true);
          box(gap,(h+2.65)/2,z,3.2,h-2.65,.24,m);
          for(const a of [gap-1.6,gap+1.6])box(a,1.4,z,.17,2.8,.32,gold);
          if(z!==front)sign(i===2?'PIER 7':'MARROW',gap,3.1,z-.21,3,true);
        }
        for(let a=x1;a<=x2;a+=i===3?.43:2)if(gap===null||Math.abs(a-gap)>1.57)box(a,h/2,z,.093,h,.32,i===0?cream:steel);
      }
      sign(name,x,i===4?3:3.65,front+dir*.21,i===4?4:8,dir<0,i===0?'#abfaff':'#ffcb78');
      if(i===1)for(const s of [-1,1]){
        const door=mesh(cube,mat(0xb9a989,{transparent:true,opacity:.73}),x+s*.8,1.32,front);
        door.scale.set(1.6,2.64,.08);doors.push({door,s});
      }
      light(x,2.6,front+dir*1.1,color,19,9);
      for(const a of i===4?[mx]:[mx-w*.25,mx+w*.25]){
        box(a,h-.38,mz,2.5,.12,.45,i===0?ice:amber);
        light(a,i===4?2.7:3.55,mz,color,i===4?15:64);
      }
    });
    for(let x=-43;x< -22;x+=3){box(x,1.8,-19.8,1.9,1.4,.18,cream);box(x,2,-19.67,1,.095,.04,red);box(x,2,-19.66,.095,1,.04,red)}
    sign('TRIAGE   +   NIGHT ADMISSIONS',-36,2.9,-19.6,7);
    box(-7,.55,-11,1.5,1.1,10,oak,true);box(-6.1,.3,-11,.08,.08,10,gold);
    for(let j=0;j<30;j++)pipe(-7,1.27,-15+rand()*8,.067,.34,j%2?red:gold);
    for(let z of [-15,-11,-7]){box(6,.42,z,5,.84,1,red,true);box(6,1,z+.45,5,1,.14,oak)}
    for(const [x,z] of [[4,-13],[-37,-12],[17,7],[-10,-31],[29,30],[21,34],[-4,36]]){
      const y=stairY(x,z);box(x,y+.46,z,2,.92,1,oak,true);box(x,y+.93,z,2.1,.08,1.1,gold);
    }
    for(let x of [15,20,30,35])for(let z of [5,10,13]){
      if(x<21&&z===5)continue;
      for(let j=0;j<(x+z)%3+1;j++){
        box(x,1+j*2,z,2.7,2,2.4,oak,true);
        for(let dx of [-1,1])box(x+dx,1+j*2,z,.12,2.04,2.45,steel);
      }
    }
    // Conservatory barrel vault
    for(let j=0;j<16;j++){
      const a=pi*j/16,b=a+pi/16,z=9-7*(Math.cos(a)+Math.cos(b))/2,y=4.6+1.85*(Math.sin(a)+Math.sin(b)),dz=7*(Math.cos(a)-Math.cos(b)),dy=3.7*(Math.sin(b)-Math.sin(a)),r=-Math.atan2(dy,dz),l=Math.hypot(dy,dz);
      for(let x=-26;x< -2;x+=3){
        if(!(x===-14&&j===8))box(x+1.5,y,z,3,.045,l+.025,wetGlass,false,0,r);
        box(x,y,z,.105,.14,l+.04,steel,false,0,r);
      }
      box(-2,y,z,.1,.14,l+.03,steel,false,0,r);
      box(-14,y,z,24,.065,.06,steel);
      for(const x of [-26,-2])box(x,(4.6+y)/2,z,.08,y-4.6+.35,dz+.02,wetGlass);
    }
    for(let z=2;z<=16;z+=2)for(let x of [-26,-2])box(x,2.3,z,.16,4.6,.16,steel);
    for(let z of [2,16])box(-14,4.6,z,24,.19,.19,steel);
    const fragment=new T.ConeGeometry(.16,.4,3),silver=mat(0xb7eaff,{roughness:.045,metalness:.42,emissive:0x14252c});
    for(let j=0;j<100;j++){
      const roof=j<19,a=rand()*6.28,l=roof?1:rand()*2.6;
      const o=mesh(fragment,silver,-14+Math.cos(a)*l*1.45,roof?8.14:.08,9.8+Math.sin(a)*l*(roof?.65:1));
      o.scale.set(rand()+.2,rand()+.4,.09);o.rotation.set(pi/2+rand()*.36,0,a);
    }
    for(let j=0;j<8;j++)box(-18+rand()*2,.17,10+rand()*1.5,1.6,.1,.3,oak,false,rand()-.5);
    sign('K17',-17,.49,10,1,true);
    for(let x of [-5,-8]){pipe(x,1.65,14,1,3.3,steel);pipe(x,4.1,14,.3,2,gold);block(x-1,x+1,13,15)}
    sign('BOILER ANNEX',-6.5,3.65,13,4,true);
    const leaves=new T.BufferGeometry(),verts=[],colors=[];
    function fern(x,y,z,hang){
      for(let k=0;k<15;k++){
        const a=rand()*6.28,u=Math.cos(a),v=Math.sin(a),len=.55+rand()*.88,col=new T.Color([0x26725b,0x53804c,0x234738,0x668b57][k%4]);
        const point=(t,w)=>[x+len*u*t-v*w,y+len*(hang?-1.5*t:3.4*t-2.9*t*t),z+len*v*t+u*w];
        for(let i=0;i<13;i++){
          const t=i/13;
          for(let s of [-1,1]){
            verts.push(...point(t,-s*.012),...point(t+.125,s*.16*(1-t)),...point(t+.09,0));
            for(let j=0;j<3;j++)colors.push(col.r,col.g,col.b);
          }
        }
      }
    }
    for(let x of [-22,-10])for(let z of [5,12]){
      box(x,.31,z,2,.62,4,oak,true);
      for(let j=0;j<10;j++)fern(x+rand()-.5,.6,z+rand()*3-1.5,false);
      fern(x,5.85,z,true);pipe(x,5.95,z,.41,.32,oak);pipe(x,6.56,z,.028,1.1,steel)
    }
    leaves.setAttribute('position',new T.Float32BufferAttribute(verts,3));leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3));leaves.computeVertexNormals();
    mesh(leaves,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}),0,0,0).castShadow=true;
    // Catwalk and hinged access gate
    for(let x=-20;x<=-4;x+=.18)box(x,2.94,7,.137,.12,2.5,steel);
    for(let z of [5.75,8.25]){
      box(-12,2.88,z,16,.25,.15,steel);box(-12,3.96,z,16,.075,.075,gold);
      for(let x=-20;x<=-4;x+=.5)box(x,3.44,z,.052,1,.052,steel);
    }
    for(let x of [-20,-4]){box(x,1.5,7,.21,3,.22,steel,true);box(x,4,7,.1,.08,2.5,gold)}
    for(let x of [-6.52,-5.48])box(x,1.55,8.37,.08,3.1,.08,gold);
    for(let y=.18;y<3;y+=.29)box(-6,y,8.38,1,.07,.09,steel);
    const grille=add(new T.Group(),-6.54,0,8.51);
    for(let j=0;j<=5;j++)mesh(cube,red,j*.21,.96,0,grille).scale.set(.06,1.9,.06);
    mesh(cube,gold,.53,1,0,grille).scale.set(1.08,.14,.1);
    sign('UPPER WALK',-6,2.56,8.55,2.45);
    const victim=makeCharacter(0x373441,"none",0x987f68,{hair:"slick"});victim.rotation.z=pi/2;add(victim,-13.9,.27,9.8);
    CASE_003.people.forEach(({p:[x,z]},i)=>{
      const o=makeCharacter([0x294e41,0x463832,0x1e2836,0xe5e4d6][i],i%2?'cap':'hair',0xc49a78,[LOOKS.nell,LOOKS.frankie,LOOKS.dermot,LOOKS.nell][i]);
      add(o,x,0,z);o.rotation.y=[-2,0,pi,0][i];block(x-.25,x+.25,z-.25,z+.25);
    });
    for(const [a,b,end] of pierRects.slice(0,3)){
      for(let z=16;z<end;z+=.5)box((a+b)/2,-.16,z+.25,b-a,.32,.49,oak);
      for(let x of [a+.3,b-.3])for(let z=17;z<end;z+=4){
        box(x,.02,z,.42,1.9,.42,oak,true);box(x,.82,z,.46,.1,.46,gold);
        if(z%12===9){box(x,2,z,.14,3.6,.14,steel);box(x,3.6,z,.36,.7,.36,amber);light(x,3.6,z,0xffa349,21,10)}
      }
    }
    sign('PIER  7',-4,2.4,35.9,4,true);box(-4,1.2,36,.16,2.4,.16,steel);
    sign('FERRY   /   01',-30,2,37,5,true);box(-30,1,37,.14,2,.14,steel);
    for(let z of [31.5,32.5])box(-35.9,0,z,.09,2.4,.09,steel);
    for(let y=-1;y<1;y+=.28)box(-35.9,y,32,.1,.06,1,steel);
    const skiff=add(new T.Group(),-37.7,-.25,32);
    for(let j=0;j<16;j++){
      const w=Math.sin(pi*(j+.5)/16)**.5;
      mesh(cube,oak,0,0,j*.34-2.55,skiff).scale.set(w*2,.14,.36);
      for(let s of [-1,1])mesh(cube,oak,s*w,.22,j*.34-2.55,skiff).scale.set(.15,.52,.36);
    }
    for(let z of [-1,1])mesh(cube,cream,0,.4,z,skiff).scale.set(1.84,.13,.38);
    box(25,-.35,30,13.95,.66,16,red);
    for(let x of [18.4,31.6]){box(x,.4,30,.15,.86,16,steel,true);box(x,.84,30,.18,.08,16,cream)}
    sign('M A R R O W',25,4.2,25.8,4,true);box(25,3.75,26,.085,1.1,.085,steel);
    for(let x of [24.95,30.15]){pipe(x,2,25.81,.47,.21,gold).rotation.x=pi/2;pipe(x,2,25.68,.39,.1,amber).rotation.x=pi/2}
    for(let z of [27,29,31])for(let x of [23.8,31.2])pipe(x,2,z,.43,.28,amber).rotation.z=pi/2;
    for(let x of [26,29]){pipe(x,2,34,.64,4,steel);pipe(x,3.6,34,.66,.42,red);block(x-.65,x+.65,33.35,34.65)}
    pipe(43,6,15,2.65,12,cream);block(40,46,12,18);
    for(let y of [3,8,12])pipe(43,y,15,2.68,1.12,red);
    pipe(43,13.3,15,1.55,1.6,amber);pipe(43,14.2,15,2.35,.28,steel);
    const beacon=add(new T.SpotLight(0xffedbb,1150,123,.19,.74,.95),43,13.3,15);port.add(beacon.target);
    const cone=mesh(new T.ConeGeometry(18,105,40,1,true),new T.MeshBasicMaterial({color:0xffedb7,transparent:true,opacity:.036,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),0,0,0);
    const axis=new T.Vector3(0,-1,0),ray=new T.Vector3();
    const riverMat=mat(0x0b2837,{roughness:.14,metalness:.35});wetSurface(riverMat,true);
    const river=mesh(new T.PlaneGeometry(200,100,180,90),riverMat,0,-.48,66);river.rotation.x=-pi/2;river.receiveShadow=true;
    const [fogCv,fc]=makeCanvas(256,128),gradient=fc.createRadialGradient(128,64,1,128,64,64);
    gradient.addColorStop(0,'rgba(169,197,219,.19)');gradient.addColorStop(1,'rgba(85,130,160,0)');fc.scale(2,1);fc.translate(-64,0);fc.fillStyle=gradient;fc.fillRect(0,0,256,128);
    const mistMat=new T.SpriteMaterial({map:colorTex(fogCv),transparent:true,depthWrite:false});
    const wisps=Array.from({length:38},()=>{let o=add(new T.Sprite(mistMat),rand()*120-60,rand(),19+rand()*40);o.scale.set(22+rand()*25,2+rand()*4,1);return o});
    for(let j=0;j<72;j++){
      const x=j%3===0?(j%2?57:-57):rand()*126-63,z=j%3===0?rand()*90-45:j%2?66:-52,h=6+rand()*30;
      box(x,h/2,z,8,h,8,steel);
      for(let k=3;k<h;k+=3)for(let u=-3;u<=3;u+=1.5)if(rand()<.3)box(x+u,k,z-Math.sign(z)*4.02,.64,1,.06,amber);
    }
    for(const [m,list] of batches){
      const batch=new T.InstancedMesh(cube,m,list.length);
      list.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));batch.receiveShadow=true;batch.castShadow=!m.transparent&&!m.isMeshBasicMaterial&&m!==groundMat;port.add(batch);
    }
    port.traverse(o=>{if((o.isMesh||o.isLight)&&o.material!==riverMat&&o.material!==groundMat&&!o.castShadow)o.layers.enable(2)});
    const clueGlow=lit(0xffdc77);
    for(const item of CASE_003.clues){
      const g=new T.Group(),id=item.id;
      const part=(x,y,z,w,h,d,m)=>{const o=mesh(cube,m,x,y,z,g);o.scale.set(w,h,d);return o};
      const disk=(x,y,z,r,m)=>mesh(new T.CylinderGeometry(r,r,.039,32),m,x,y,z,g);
      if(id==='stopped'||id==='seal'){
        disk(0,0,0,.245,gold);disk(0,.025,0,.21,cream);
        if(id==='stopped'){
          for(let i=0;i<12;i++)disk(.18*Math.sin(i*pi/6),.034,.18*Math.cos(i*pi/6),.009,steel);
          for(let [a,l] of [[1.3,.11],[3.6,.17]]){a*=pi/6;part(l*Math.sin(a)/2,.065,-l*Math.cos(a)/2,.014,.012,l,steel).rotation.y=-a}
          disk(0,0,-.26,.05,gold)
        }else part(0,.055,0,.31,.02,.055,red);
      }else if(id==='wrench'){
        part(0,0,0,.7,.09,.09,red);part(-.32,0,0,.11,.1,.32,steel);part(-.23,0,-.14,.19,.1,.07,steel);part(.18,-.05,.1,.31,.015,.28,cream).rotation.y=.35;
      }else if(id==='boiler'){
        mesh(new T.TorusGeometry(.105,.025,8,26),gold,-.19,0,0,g).rotation.x=pi/2;part(.09,0,0,.38,.04,.048,gold);part(.22,0,.05,.085,.04,.12,gold);
      }else if(id==='dry'){mesh(fragment,silver,0,0,0,g).rotation.x=pi/2}
      else if(id==='radio'){part(0,0,0,.61,.1,.39,steel);for(let x of [-.15,.15]){disk(x,.06,0,.107,cream);disk(x,.07,0,.052,steel)}}
      else{
        part(0,0,0,.49,id==='log'?.09:.018,.37,cream);
        for(let j=0;j<6;j++)part(-.026,.055,-.13+.05*j,.33-rand()*.08,.009,.011,j===0?red:steel);
      }
      g.rotation.x=.26;item.model=g;add(g,item.p[0],item.y+.048,item.p[1]);clueMeshes.push(g);
      item.spark=mesh(new T.SphereGeometry(.057,5,4),clueGlow,item.p[0],item.y+.36,item.p[1]);
    }
    return (t,dt)=>{
      sun.castShadow=showShadows;express.position.z=t*12%240-80;
      ray.set(Math.cos(t*.32),-.21,Math.sin(t*.32)).normalize();
      effects.harborRay.value.copy(ray);beacon.target.position.copy(beacon.position).addScaledVector(ray,100);
      cone.position.copy(beacon.position).addScaledVector(ray,52.5);cone.quaternion.setFromUnitVectors(axis,ray);
      skiff.position.y=-.25+.073*Math.sin(1.5*t);skiff.rotation.z=.052*Math.cos(1.25*t);
      wisps.forEach((o,i)=>{o.position.x+=dt*(.32+i*.009);if(o.position.x>60)o.position.x=-60});
      grille.rotation.y=flags.has('boiler')?-1.55:0;
      for(const {door,s} of doors)door.position.x+=(-1+s*(Math.hypot(playerPos.x+1,playerPos.z+4)<3?2.4:.8)-door.position.x)*Math.min(1,dt*8);
      for(const item of CASE_003.clues){item.spark.visible=!examined.has(item.id);item.spark.rotation.y=t*2;item.spark.position.y=item.y+.38+.07*Math.sin(3*t)}
    };
  }
  let animatePort;
  function climb(){
    if(!flags.has('boiler'))return toast('Gate locked · Look behind the west fern beds.');
    level=1-level;playerPos.set(-6,level*3,level?7:9.3);yaw=level?-Math.PI/2:Math.PI;pitch=level?-.32:0;near=null;
  }
  // Built once, only for 004. Static pieces share geometry and instance buffers.
  function makeSable(){
    const T=THREE,pi=Math.PI,root=riverCity,stone=0x7e8581,iron=0x25333d,oak=0x775038,
      brass=0xb88c52,cream=0xe1cfaa,sea=0x265658,red=0x933b32,ink=0x14232c,
      amber=0xffc575,white=0xc9ecf5,blue=0x4497ab;
    const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,12),ball=new T.SphereGeometry(.5,10,8);
    const basic=new T.MeshBasicMaterial({color:0xffffff}),solid=new T.MeshStandardMaterial({roughness:.53,metalness:.12}),
      glass=new T.MeshStandardMaterial({color:0x91d5de,transparent:true,depthWrite:false,opacity:.23,roughness:.12});
    const palette=new Map(),batches=new Map(),dummy=new T.Object3D(),lights=[],signs=[],actors=[],events=[];
    let seed=43943;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function paint(c,glow=false){
      if(c.isMaterial)return c;
      const k=c+(glow?0x1000000:0);if(!palette.has(k))palette.set(k,glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.48}));
      return palette.get(k)
    }
    function put(g,x,y,z,parent=root){g.position.set(x,y,z);parent.add(g);return g}
    const group=(x,y,z,g)=>put(new T.Group(),x,y,z,g);
    function prop(x,y,z,w,h,d,c,g=root,geo=cube,glow=false){
      const m=put(new T.Mesh(geo,paint(c,glow)),x,y,z,g);m.scale.set(w,h,d);m.castShadow=!glow;m.receiveShadow=true;return m
    }
    // The moving hulls and clusters also have a single draw per material.
    function pack(g){
      for(const geo of [cube,ball,cyl])for(const mat of [solid,basic]){
        const old=g.children.filter(o=>o.geometry===geo&&!!o.material.isMeshBasicMaterial===(mat===basic));
        if(old.length<2)continue;
        const mesh=new T.InstancedMesh(geo,mat,old.length);
        old.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,o.material.color);g.remove(o)});
        mesh.castShadow=mesh.receiveShadow=mat===solid;g.add(mesh);
      }
    }
    function piece(x,y,z,w,h,d,c,mat=solid,geo=cube,rot=0,roll=0){
      if(c.isMaterial){mat=c;c=0xffffff}
      const region=(Math.floor(x/45)+4)*10+Math.floor(z/40);
      const k=mat.id+':'+geo.id+':'+region;
      if(!batches.has(k))batches.set(k,{mat,geo,items:[]});
      dummy.position.set(x,y,z);dummy.rotation.set(0,rot,roll);dummy.scale.set(w,h,d);dummy.updateMatrix();
      batches.get(k).items.push([dummy.matrix.clone(),new T.Color(c)]);
    }
    const B=piece,lit=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,basic);
    const post=(x,y,z,d,h,c)=>B(x,y,z,d,h,d,c,solid,cyl);
    const block=(x,z,w,d,up=false)=>(up?officeWalls:riverWalls).push({x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2});
    const lamp=(x,y,z,c,p=30,cut=999)=>lights.push({x,y,z,c,p,cut});
    const lampPool=Array.from({length:6},()=>put(new T.PointLight(amber,1,17,1.5),0,0,0));
    const ambient=put(new T.HemisphereLight(0xb9d4e1,0x513320,.84),0,0,0);
    const panelCache=new Map();
    function sign(text,x,y,z,w,back=false,colour='#ffdf98',bg='#122830',aspect=5){
      const k=[text,colour,bg,aspect].join('|');
      if(!panelCache.has(k)){
        const [cv,c]=makeCanvas(512,Math.ceil(512/aspect)),h=cv.height;
        c.fillStyle=bg;c.fillRect(0,0,512,h);c.strokeStyle=c.fillStyle=colour;c.lineWidth=3;c.strokeRect(5,5,502,h-10);
        const lines=text.split('|');c.textAlign='center';c.textBaseline='middle';
        c.font='bold '+Math.floor(.6*h/lines.length)+'px Georgia';
        lines.forEach((t,i)=>c.fillText(t,256,h*(i+.5)/lines.length+1,480));
        panelCache.set(k,new T.MeshBasicMaterial({map:colorTex(cv)}));
      }
      const m=put(new T.Mesh(new T.PlaneGeometry(w,w/aspect),panelCache.get(k)),x,y,z);
      m.rotation.y=back?pi:0;signs.push(m);return m
    }
    function surface(x,y,z,w,d,m){
      const o=put(new T.Mesh(new T.PlaneGeometry(w,d),m),x,y,z);o.rotation.x=-pi/2;o.receiveShadow=true;return o
    }
    const riverMat=new T.MeshStandardMaterial({color:0x1a3a43,roughness:.17,metalness:.45});
    wetSurface(riverMat,true);
    const river=surface(0,-1,0,346,35.02,riverMat),flood=surface(0,-.4,42,240,49,riverMat);
    flood.visible=false;
    for(const side of [-1,1]){
      surface(0,0,48.75*side,240,62.5,groundMat);
      B(0,-1.52,18*side,240,3,1,wallMat);
      for(let x=-118;x<120;x+=4){
        B(x,.04,side*17.82,3.93,.15,.6,stone);
        if(x%12===2)post(x,.28,side*18.3,.42,.55,iron);
      }
      for(let x=-115;x<=115;x+=10){
        const h=7+Math.floor(rnd()*8)*3;
        B(x,h/2,side*89,10,h,15,ink);
        for(let y=3;y<h;y+=3)for(let i=-3;i<=3;i+=2)if(rnd()<.48)lit(x+i,y,side*81.42,.75,1.35,.08,rnd()<.4?0xb58253:0x566369)
      }
      for(let x=-114;x<120;x+=19){
        const z=side*20.6,cut=side>0?57+(x+114)*.13:999;
        post(x,2.55,z,.15,5.1,iron);post(x,.54,z,.44,1,iron);post(x,5.32,z,.75,.2,iron);
        const bulb=prop(x,4.86,z,.42,.75,.42,side<0?white:amber,root,cyl,true);
        events.push(()=>bulb.visible=night.min<cut);lamp(x,4.4,z,side<0?white:amber,50,cut);
        block(x,z,.36,.36)
      }
    }
    // The city and its miniature share the same footprints.
    case4Rooms.forEach(({name,x,z,w,d,x1,x2,z1,z2,front},i)=>{
      const s=front>z?1:-1,north=z<0,gauge=i===6,depth=gauge?1.05:1.9,
        h=gauge?3.4:4.5,top=gauge?h:i===1?10:i===2?16:north?11:7.6,
        m=north?stone:wallMat,trim=north?cream:oak;
      B(x,.021,z,w,.042,d,i===0?stone:woodFloorMat);
      for(const a of [x1,x2]){
        B(a,top/2,z,.25,top,d,m);block(a,z,.25,d);
      }
      B(x,top/2,2*z-front,w,top,.28,m);block(x,2*z-front,w,.28);
      for(const a of [-1,1]){
        const width=w/2-depth,cx=x+a*(w/2+depth)/2;
        B(cx,h/2,front,width,h,.28,m);block(cx,front,width,.28);
        B(x+a*depth,1.48,front,.22,3,.5,trim);
      }
      B(x,(h+2.85)/2,front,2*depth,h-2.85,.27,m);
      B(x,h,z,w+.3,.22,d+.3,iron);
      if(!gauge){
        B(x,(top+h)/2,front,w,top-h,.27,m);B(x,top,z,w+.6,.36,d+.6,iron);
        B(x,h,front,w+.25,.37,.7,trim);B(x,top-.45,front,w+.2,.23,.69,trim);
        for(let a=x1+1.75;a<x2-1;a+=3.4){
          for(let y=1.9;y<top-1;y+=3.6){
            if(Math.abs(a-x)<3&&y<5)continue;
            B(a,y,front+s*.18,1.76,2.4,.15,iron);
            const hue=rnd()<.33?0x253440:north?0xd6bf8e:0xaa7746;
            for(let u of [-.35,.35])lit(a+u,y,front+s*.27,.59,1.82,.04,hue);
            B(a,y+.16,front+s*.31,1.52,.08,.05,iron);
            B(a,y-1.09,front+s*.32,1.94,.14,.39,trim);
          }
        }
        if(!north)sign('PURCHASE|2 OCTOBER',x+2.54,1.52,front-.44,.99,true,'#403729','#cdb692',.94);
        for(const a of [x-w*.26,x+w*.26]){
          lit(a,h-.24,z,1.72,.12,.62,i===0?white:amber);lamp(a,3.58,z,i===0?white:amber,61);
        }
      }
      sign(name.toUpperCase(),x,gauge?2.98:3.59,front+s*.45,gauge?3.6:Math.min(9,w*.75),s<0,north?'#ffdd95':'#b3ece6');
      lamp(x,2.9,front+s*.75,north?white:amber,28);
      if(i===1){
        B(x,4.55,z,w,.1,d,woodFloorMat);lamp(-52,7.9,-42,amber,80);
        for(const a of [x1,x2])block(a,z,.3,d,true);
        for(const a of [z1,z2])block(x,a,w,.3,true);
      }
    });
    for(const side of [-1,1])for(const bank of [-1,1])for(let j=0;j<6;j++){
      const x=side*128,z=bank*(25+j*11),h=8+20*rnd();
      B(x,h/2,z,12,h,10.8,ink);
      for(let a=-4;a<=4;a+=2)for(let y=3;y<h;y+=3)if(rnd()<.4)lit(x-side*6.07,y,z+a,.1,1.47,.81,0xb79465);
    }
    // Bridges and the obstruction at the west end of the reach.
    for(const [a,b] of [[-121,-108],[-102,-6],[6,71],[81,121]])riverWalls.push({x1:a,x2:b,z1:-17.5,z2:17.5});
    for(const [x,w] of [[-105,6],[0,12],[76,10]]){
      B(x,-.25,0,w,.48,35,iron);surface(x,0,0,w,35,asphaltMat);
      for(const dx of [-1,1]){
        const a=x+dx*(w/2-.1);
        B(a,1,0,.15,.12,35,brass);
        for(let z=-17;z<=17;z++)B(a,.48,z,.075,1,.075,iron);
        for(let z of [-14,0,14]){
          B(a,.7,z,.48,1.42,.5,iron);lit(a,1.55,z,.32,.32,.32,amber)
        }
      }
      for(let j of [-12,0,12])B(x,-1.7,j,w+.4,2.7,1.25,stone);
    }
    sign('FOUNDERS’ BRIDGE',-3.4,1.05,-16.8,4.6,true);
    sign('THE SHALLOWS',-3.4,1.05,17.15,4.6,true);
    sign('NORTH BANK',3.4,1.05,17.15,4.6);
    B(-5.79,.55,-4,.38,1,2,stone);B(-5.55,1.06,-4,.13,.034,1.2,cream);B(-5.55,1.06,-4,.42,.035,.16,cream);
    // Tall tide staff, graduated on both banks and both faces of the pier.
    B(6,2.35,0,1.2,8,1.2,cream);
    for(let i=-5;i<25;i++){
      const w=i%4===0?1.24:.54;
      for(let j of [-1,1]){B(6,i*.25,.62*j,w,.1,.04,red);B(6+j*.62,i*.25,0,.04,.1,w,red)}
    }
    for(let j of [-1,1])sign('S A B L E',6,6,j*.66,2.8,j<0);
    const indicator=prop(6,0,0,1.36,.18,1.36,0x80f0cf,root,cube,true);
    for(let z=-16;z<=16;z+=4){
      B(-109,-.4,z,.5,1,4,stone);lit(-108.6,-.47,z,.16,.68,3.57,0x86a7ac);
      B(-99,.16,z,.45,.36,4,oak);post(-99,.06,z,.41,.97,iron);
      for(let j=0;j<10;j++)B(-99+rnd()*1.6,-.07,z+rnd()*2,.32,.06,.2,cream,solid,cube,rnd()*3)
    }
    for(let z of [2,7,-4,-9])B(-97.9,.15,z,1.4,1,1.4,oak);
    sign('POLICE   /   KEEP CLEAR',-103,1,1,3,true,'#221c18','#d1b258');
    for(let j of [-1,1])for(let z of [-13,13]){
      const x=76+j*4.8;
      B(x,5,z,.56,10,.6,iron);B(76,9.8,z,10,.5,.55,iron);
      for(let k=1;k<10;k+=2)B(x,k,z,.7,.18,.7,brass);
      sign('CUSTOMS   •   LIFT',76,8.7,z,7,z<0);
    }
    for(let z=-75;z<80;z+=10)for(let x of [112,117])B(x,3.35,z,.48,9.9,.6,iron);
    B(114.5,8.32,0,6,.53,170,iron);
    for(let z=-80;z<80;z+=1.8)B(114.5,8.66,z,6,.13,.22,oak);
    const train=group(114.5,10.1,-80);
    for(let i=0;i<3;i++){
      prop(0,0,i*11,3,2.68,10,iron,train);
      for(let j=0;j<6;j++)prop(-1.52,.23,i*11+j*1.5-4,.08,.95,.87,amber,train,cube,true);
    }
    post(110,1.35,21,.13,2.7,iron);B(110,1.4,21,.5,.5,.5,stone);B(110,1.95,21,.22,.74,.1,ink);
    // Each vessel rotates around its mooring. The pointed bow starts facing west.
    const boats=[];
    for(const [x,z,size] of [[-13,3,1],[89,1,1.5],[-60,-6,1],[37,6,.88],[57,-7,.78],[-87,6,.76]]){
      const hull=group(x,0,z);hull.scale.setScalar(size);
      for(let i=0;i<14;i++){
        const beam=Math.min(2.45,.35+i*.59);
        prop(i*.53-3.45,.09,0,.55,.86,beam,iron,hull);
        prop(i*.53-3.45,.53,0,.55,.12,beam,red,hull)
      }
      prop(1.65,1.2,0,2.45,1.4,1.98,cream,hull);
      prop(1.65,1.94,0,2.78,.17,2.28,iron,hull);
      for(let j of [-1,1])prop(1.55,1.48,j,1.62,.45,.06,amber,hull,cube,true);
      prop(-2,1.8,0,.1,2.55,.1,oak,hull);prop(-2,3.07,0,.28,.36,.28,white,hull,cube,true);
      pack(hull);boats.push(hull);
    }
    sign('PATIENCE   /   COAL',79.7,1.26,1,3.8,true);
    const foam=new T.InstancedMesh(cube,paint(0x839d9d,true),32);
    for(let i=0;i<32;i++){
      dummy.position.set(rnd()*42-21,0,34*rnd()-17);dummy.rotation.set(0,0,0);dummy.scale.set(.2+rnd()*1.9,.018,.018+rnd()*.037);dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix)
    }
    const wakes=[foam];
    for(let i=1;i<8;i++)wakes.push(foam.clone());
    root.add(...wakes);
    // First bubbles through the drains, then standing water over the kerb.
    const drains=group(0,0,0);
    for(const x of [-89,-65,-39,-12,12,39,61,87]){
      B(x,.025,23,1.1,.04,.8,iron);
      for(let j=-4;j<=4;j++)B(x+.115*j,.058,23,.04,.05,.74,stone);
      for(let i=0;i<8;i++)prop(x+rnd()*.77-.4,.07,22.72+rnd()*.6,.27,.13+rnd()*.35,.23,0x58868e,drains,ball)
    }
    pack(drains);
    // Assize Square, the model's sponsor and Finch's cedar drawers.
    for(let a of [-1,1]){
      sign('VAIL|A DRY CITY',a*8,8,-50.54,5,false,'#efe3c9','#903735',.72);
      for(let i=0;i<8;i++)for(let j=0;j<3;j++)B(a*(3+i*1.39)+j*.08,.15+.27*j,-49,1.41,.31,.78,0xaa9a75);
      for(let i=0;i<3;i++)post(a*(4+i*3.9),2.77,-50.26,.7,5.5,cream);
    }
    B(4,1,-54,4,2,.26,glass);sign('WHERE DO THEY GO',4,1.55,-53.82,3.7,false,'#b3d4d6','#364b53');
    for(let i=0;i<7;i++)B(2.66+i*.41,.62,-54,.36,.25+rnd()*1.08,.18,cream);
    for(let i=0;i<12;i++)for(let j=0;j<7;j++){
      B(22+i, .42+j*.38,-43.54,.96,.36,.8,oak);B(22+i,.42+j*.38,-43.11,.23,.07,.06,brass)
    }
    lamp(29,2,-38,amber,28);
    sign('1891   /   1928',-8,1.36,-50.46,2.4);
    for(let i=0;i<12;i++)B(-9+rnd()*2,1.56+rnd()*.3,-50.4,.23,.22,.08,cream);
    // Infirmary tray, oilskin, double knots and clock eleven minutes slow.
    B(-91,.86,-46,5,.21,1.6,stone);block(-91,-46,5,1.6);
    B(-91,1,-46,2,.19,1.3,0xe4af21);B(-90,1,-46,.44,.17,.34,oak);
    for(let j of [-1,1]){B(-92.4,1.27,-46+j*.22,.41,.58,.32,iron);B(-92.23,1.37,-46+j*.22,.19,.05,.36,cream)}
    B(-91,1.14,-45.51,1,.05,.05,iron);
    sign('MORTUARY',-91,3.6,-49.68,5);
    const clock=group(-91,2.49,-49.46);prop(0,0,0,1.5,.1,1.5,cream,clock,cyl).rotation.x=pi/2;
    const hands=[group(0,0,.06,clock),group(0,0,.07,clock)];
    hands.forEach((g,i)=>prop(0,.23+.08*i,0,.05,.46+.16*i,.025,ink,g));
    // Regent ballroom. Six tables, ten places each.
    const servings=group(0,0,0);
    for(const x of [51,61,71])for(const z of [-46,-40]){
      B(x,.8,z,4.6,.14,1.76,cream);block(x,z,4.5,1.7);
      for(let j=0;j<10;j++){
        const dx=x-1.8+(j%5)*.9,s=j>4?1:-1;
        B(dx,.43,z+s*1.43,.61,.15,.59,red);B(dx,.74,z+s*1.68,.61,.97,.1,oak);
        post(dx,.9,z+s*.57,.46,.056,cream);
        if(j%3===0)prop(dx,.99,z+s*.56,.28,.13,.26,oak,servings,ball)
      }
    }
    for(let j=0;j<6;j++)B(49,.21+j*.38,-36,1.6,.36,1.4,cream);
    sign('PIELAND',49,1.16,-35.26,1.43);
    for(let j=0;j<4;j++)B(73,.47,-51+j,1.2,.91,.9,ink);
    post(61,1.21,-46,.95,.68,glass);
    for(let j=0;j<8;j++)B(61+.22*Math.sin(j*.55),1.55+j*.08,-46,.17,.15,.2,glass);
    sign('SUITE 6',61,2.76,-54.7,3.1);B(61,1.37,-54.7,4,2.66,.28,red);
    sign('EMBANKMENT SET TO PASS',100,3.1,-46.72,12);
    for(let j=0;j<3;j++){B(95+j*5,.62,-44,4,1.24,2,iron);block(95+j*5,-44,4,2);B(95+j*5,1.31,-44,3.34,.06,1.2,cream)}
    // The model basin and the office above it.
    const sx=-48,sz=-40,k=.041;
    block(sx,sz,10,6.7);B(sx,.32,sz,10,.64,6.7,oak);
    for(let s of [-1,1]){
      B(sx,.695,sz+s*2.02,9.87,.11,2.58,0xb3a277);
      B(sx,.72,sz+3.33*s,10,.12,.08,brass);
    }
    for(const {x,z,w,d} of case4Rooms){
      const h=z<0?.43:.24;B(sx+x*k,.74+h/2,sz+z*k,w*k,h,d*k,z<0?cream:red);
      B(sx+x*k,.76+h,sz+z*k,w*k+.04,.04,d*k+.06,iron);
    }
    for(let i=0;i<35;i++){
      const x=sx-4.34+(i%18)*.5,z=sz+1.05+Math.floor(i/18)*1.36;
      B(x,.89,z,.32,.29,.35,oak);B(x,1.04,z,.35,.045,.4,iron);B(x,.82,z,.329,.03,.37,blue)
    }
    for(const x of [-105,0,76,114]){
      B(sx+x*k,1.02,sz,.32,.086,1.6,iron);
      for(const z of [-.6,.6])B(sx+x*k,.84,sz+z,.25,.38,.06,brass);
    }
    for(let i=0;i<2;i++){B(sx+2.4+i,1,sz-2.7,.52,.37,.45,i?red:sea);sign(i?'PIELAND':'LANTERN',sx+2.4+i,1,sz-2.45,.54)}
    const miniature=surface(sx,.7,sz,9.86,1.43,new T.MeshStandardMaterial({color:0x206397,emissive:0x0a3967,roughness:.16}));
    const gate4=prop(-51.7,1,-39.35,.55,.42,.07,brass);
    const waves4=group(sx,.71,sz);
    for(let j=0;j<21;j++)prop(rnd()*8-4,.003,rnd()*1.16-.58,.16,.005,.014,0x78cfea,waves4,cube,true);
    sign('COMMISSIONER’S BENEVOLENT FUND',sx,.52,sz+3.37,4.2,false,'#271f13','#c7a364',9);
    sign('RIVER CONSERVANCY    •    SABLE   1 : 24',sx,3.1,-50.72,14);
    for(const a of [-51,-45]){
      post(a,3.84,-40,.042,1.31,iron);post(a,3.22,-40,1.04,.19,brass);
      lit(a,3.09,-40,.68,.08,.68,white);lamp(a,2.97,-40,white,47)
    }
    B(-60,.69,-47,1.63,1.38,1.43,iron);post(-60,2.55,-47,.47,3.45,iron);
    lit(-60,.56,-46.27,.95,.42,.05,0xd46e27);
    B(-59,1,-34,2.3,.12,.76,oak);post(-59,1.34,-34,.36,.58,blue);
    for(let j=0;j<9;j++)B(-34, .25+j*.5,-34-j*.66,2.45,.5,.7,oak);
    block(-34,-36.6,2.4,6.3);
    for(let y of [2.3,6.8])sign(y<4?'↑  CHIEF ENGINEER':'↓  MODEL ROOM',-35.94,y,-34,3.2);
    B(-54,5.44,-44,4,.24,1.53,mahoganyMat);block(-54,-44,4,1.5,true);
    B(-44,5.36,-44,3.5,.16,1.2,mahoganyMat);block(-44,-44,3.5,1.2,true);
    for(let i=0;i<6;i++){
      B(-60+i*4.72,6.9,-50.71,2.7,3.1,.16,brass);B(-60+i*4.72,6.9,-50.59,2.4,2.85,.12,oak);
      B(-60+i*4.72,7.32,-50.34,.93,1.14,.32,stone,solid,ball);B(-60+i*4.72,6.22,-50.34,1.77,1.15,.4,iron,solid,ball);
    }
    B(-44,5.94,-44,.96,.94,.09,brass);B(-44,5.95,-43.94,.84,.84,.04,oak);
    B(-44,6.1,-43.89,.25,.28,.03,cream,solid,ball);B(-44,5.79,-43.89,.41,.4,.03,iron);
    // South Bank interiors and the evidence of lives still being lived.
    const wheel=group(-96,1.48,43.65);
    put(new T.Mesh(new T.TorusGeometry(.91,.09,6,26),paint(red)),0,0,0,wheel);
    for(let i=0;i<4;i++)prop(0,0,0,.1,1.79,.1,red,wheel).rotation.z=i*pi/4;
    sign('SLUICE   3',-96,3.02,43.4,4.6,true);
    for(let x of [-92,-91.6])B(x,.26,33,.34,.49,.59,oak);
    post(-96,.73,35,.72,1.1,stone);post(-96,1.46,35,.37,.35,iron);
    sign('OPERATIONAL',-63,2.43,31.76,3.42,true,'#302919','#e5d39c');
    for(let i=0;i<5;i++){
      const x=-69+i*3,z=44;
      B(x,.54,z,2.6,1.08,2.32,oak);block(x,z,2.6,2.32);
      for(let j=0;j<16;j++)B(x-1+rnd()*2,1.15+rnd()*.2,z-1+rnd()*2,.49,.27,.25,red,solid,cube,rnd()*2);
      sign('REX  •  '+(204+i),x,.66,z-1.19,2,true)
    }
    B(-35,1.45,35.42,8,2.9,.29,wallMat);block(-35,35.42,8,.29);
    sign('CUTLER’S ALLEY',-35,2.49,35.22,4.6,true);
    const chalkLines=group(-35,0,35.23);
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      prop(-2.9+i,.19+.17*j+rnd()*.1,0,.54,.025,.026,cream,chalkLines)
    }
    const monday=sign('MON  •  1:00    1:05    1:10',-35,1.83,35.16,4.1,true,'#f7e9cb','#394346',8);
    prop(2.3,1.6,-.06,.14,.22,.05,amber,chalkLines,cube,true);
    const spill=group(-24,.12,30);
    for(let j=0;j<36;j++)prop(rnd()*1.52,.03,rnd()*1.15,.09,.024,.05,0xe8bc77,spill);
    for(let j=0;j<6;j++)B(-26+j%3,.15+Math.floor(j/3)*.33,30,1.04,.38,.73,0xb59f7d,solid,ball);
    // No explanatory text at No. 9. The marks speak for themselves.
    for(let j=0;j<6;j++){
      const y=.82+j*.14;
      B(-20.86,y,34.73,.24,.025,.05,ink);B(-17.14,.32+j*.123,34.73,.26,.034,.05,blue);
      sign((j?'':'M.E.  ')+(j+7),-21.17,y,34.71,.38,true,'#433731','#bc9f7a',3);
    }
    sign('9',-19,2.49,34.76,.55,true,'#efe4bf','#293838',1);
    // Union, market, floating boards and laundry.
    B(35,.68,46,2.2,1.35,1.6,iron);post(35,1.45,46,.82,.23,brass);
    sign('TENANTS   /   MEETING',37,2.44,49.78,6,true);
    B(37,1.27,49.79,2.6,1.6,.07,oak);
    for(let a of [-.8,-.4,0,.4,.8])B(37+a,1.36,49.68,.32,.44,.1,cream,solid,ball);
    B(37,1.38,49.55,.56,.12,.03,stone,solid,cube,0,.38);
    for(let x of [-3,7,17]){
      for(let j=0;j<10;j++)B(x-3.15+j*.7,3.22,36,.7,.22,4.6,j%2?sea:cream);
      for(let j of [-3,3])post(x+j,1.59,36,.14,3.2,iron);
      B(x,.87,36,5.8,.18,1.54,oak);block(x,36,5.82,1.5);
      lamp(x,2.8,35.8,amber,22,81)
    }
    post(6,1.26,36,1.29,.63,iron);post(6,1.59,36,1.15,.04,0xcd8044);lit(6,.95,35.33,.8,.13,.24,amber);
    sign('HOT SOUP',7,2.63,33.72,3.5,true);
    const boards=group(6,.065,32);
    for(let i=0;i<20;i++)prop(i*.58-5.6,0,0,.55,.11,2.2,oak,boards);
    for(let z of [62,69])for(let a of [-1,1]){
      B(6+a*7,2.74,z,8,.08,.08,iron);
      for(let j=0;j<9;j++){const x=6+a*(3+j*.91);B(x,1.86,z,.72,1.37,.07,cream);B(x,2.32,z,1.09,.43,.08,cream)}
    }
    // Evacuation vignettes. Only the changing pieces need separate scene nodes.
    for(let j=0;j<12;j++){
      const x=83+j%4*6.4,z=38+Math.floor(j/4)*5.8;
      B(x,.57,z,2,.22,3.48,cream);B(x,.74,z+1.13,1.57,.2,.73,stone);block(x,z,2,3.48);
      for(let a of [-1,1])for(let b of [-1,1])post(x+a*.84,.32,z+b*1.54,.1,.63,iron);
    }
    const evac=Array.from({length:9},(_,j)=>{
      const g=group(0,0,0);prop(0,.88,0,.57,1.26,.43,[oak,sea,red][j%3],g);prop(0,1.65,0,.39,.47,.4,cream,g,ball);
      for(let a of [-1,1])prop(a*.18,.32,0,.19,.64,.23,iron,g);
      return g
    });
    const dog=group(83,.19,37);prop(0,0,0,.73,.31,.51,oak,dog,ball);prop(.32,.03,.18,.34,.31,.37,oak,dog,ball);
    prop(.37,.15,.22,.18,.21,.15,iron,dog,ball);
    const boy=group(84.45,0,37);prop(0,.46,0,.54,.91,.46,blue,boy);prop(0,1.04,0,.36,.39,.38,cream,boy,ball);
    const soup=group(96,1.04,35);prop(0,-.19,0,4,.19,1.66,oak,soup);prop(0,.32,0,1.54,.9,1.54,iron,soup,cyl);prop(0,.77,0,1.41,.055,1.41,0xcf8646,soup,cyl);
    for(let j=0;j<3;j++){
      const x=21+j*24;post(x,1.55,25,.22,3.1,oak);
      sign('LOST|BOSUN',x,1+j*.7,24.86,1.04,true,'#432f21','#d5c18f',.86)
    }
    B(59,2.16,30.6,11,4.32,.4,iron);B(59,1.58,28.82,11,3.14,.08,glass);block(59,29.74,11,2.06);
    sign('A DRY CITY',59,3.62,28.77,7.91,true);
    for(let i of [-2,0,2]){
      B(59+i,1.22,29.7,.83,1.68,.61,0xc29941);B(59+i,2.21,29.7,.5,.57,.5,cream,solid,ball);
      for(let j of [-1,1])post(59+i+j*.2,.32,29.7,.16,.62,stone);
    }
    const chairs=group(-19,0,33);
    for(let x of [-1.3,1.3]){prop(x,.52,0,.68,.13,.71,oak,chairs);prop(x,.93,.32,.71,.83,.12,oak,chairs);for(let j of [-1,1])prop(x+j*.24,.25,0,.1,.5,.47,oak,chairs)}
    // Their occupied doorway is across the lane from the empty No. 9.
    B(-45,3.5,44,8,7,9,wallMat);block(-45,44,8,9);B(-45,1.44,39.43,3.9,2.88,.2,ink);
    sign('PURCHASE|2 OCTOBER',-42.42,1.66,39.28,1,true,'#382a22','#dbc694',.93);
    const candle=group(-45,5.3,39.23);prop(0,0,0,3.42,2.41,.12,amber,candle,cube,true);
    for(let j of [-.79,.79]){prop(j,.23,-.14,.45,.5,.2,ink,candle,ball);prop(j,-.52,-.14,.91,1.29,.2,ink,candle,ball)}
    prop(0,-.83,-.16,.1,.43,.09,white,candle,cube,true);
    for(let i=0;i<22;i++){
      const x=-114+10.75*i;
      if(x>-10&&x<22||x>70)continue;
      const h=4+rnd()*6;
      B(x,h/2,69,10,h,14,wallMat);B(x,1.5,61.88,1.68,3,.22,oak);block(x,69,10,14);
      sign('PURCHASE|2 OCTOBER',x,1.63,61.7,.79,true,'#382a22','#dbc694',.91);
      for(let j of [-3,3])lit(x+j,2.33,61.92,1.36,1.85,.24,0xa97345)
    }
    // The same small props sit in the scene and on the evidence turntable.
    function exhibit(item){
      const id=item.id,g=group(item.p[0],1.04,item.p[1]);
      const P=(x,y,z,w,h,d,c,geo)=>prop(x,y,z,w,h,d,c,g,geo);
      if(id==='specs'){
        for(const a of [-1,1]){
          put(new T.Mesh(new T.TorusGeometry(.112,.012,6,22),paint(brass)),a*.137,0,0,g).rotation.x=pi/2;
          P(a*.249,.025,.12,.015,.014,.25,brass);
        }
        P(0,0,0,.065,.02,.02,brass);
      }else if(id==='drum'){
        P(0,.14,0,.48,.36,.48,cream,cyl);
        for(const y of [-.04,.33])P(0,y,0,.5,.043,.5,brass,cyl);
        for(let i=0;i<33;i++)P(.24*Math.cos(i*.19),.055+.0008*(i-16)**2,.24*Math.sin(i*.19),.035,.025,.04,blue);
        P(.25,.26,.04,.06,.27,.04,iron)
      }else if(id==='brick'){
        P(0,.08,0,.58,.21,.34,red);
        for(let j=-1;j<=1;j++)P(.15*j,.19,0,.074,.011,.11,oak,cyl)
      }else if(id==='book'){
        P(0,.11,0,.56,.31,.31,oak);P(0,.24,.05,.58,.11,.28,0xaf8051);
        for(const j of [-.16,.16])P(j,.14,0,.061,.36,.33,brass);
        P(.22,.15,.22,.37,.08,.43,cream)
      }else{
        item.art=true;
        const ledger=['fund','tobacco','barge'].includes(id);
        if(ledger)P(0,0,0,.67,.06,.44,sea);
        P(0,.042,0,.61,.036,.41,cream);
        for(let i=0;i<7;i++)P(-.05,.065,.043*i-.12,.43-(i%3)*.04,.006,.01,i?iron:red);
        if(ledger)P(0,.067,0,.013,.005,.4,oak);


      }
      item.model=g;
      if(['chalk','table'].includes(id))g.visible=false;
      else if(id==='specs'){g.position.y=.78;item.y=.78}
      else{
        if(id!=='book'){
          const [x,z]=item.p;B(x,.47,z,1.42,.94,.85,oak);B(x,.95,z,1.52,.08,.92,brass);block(x,z,1.43,.87);
        }
      }
    }
    case4Evidence.forEach(exhibit);
    // Small objects that can corroborate or mislead.
    for(const [id,x,z] of [['plates',62,-50],['row',69,-50],['note',40,45],['draft',96,-40],['wet',-95,35]]){
      B(x,.46,z,1.5,.92,.88,oak);block(x,z,1.5,.88);
      if(id==='row'){B(x,1,z,1.6,.068,.08,iron);B(x-.32,1,z,.72,.18,.25,ink)}
      else B(x,.97,z,.66,.06,.48,id==='wet'?iron:cream)
    }
    B(-45,.84,-18.08,3.4,.09,.09,brass);
    for(let j=0;j<8;j++)B(-45,-.125*j,-17.6+j*.28,3,.13,.3,stone);
    // The south-side population has a real destination.
    for(const obj of [train,servings,chairs,waves4,spill,chalkLines,boards])pack(obj);
    const styles=[{...PATRON_LOOKS[2],age:true,hairColor:0xbbbab1},PATRON_LOOKS[6],PATRON_LOOKS[4],PATRON_LOOKS[3],{...PATRON_LOOKS[5],h:.69,w:.69},PATRON_LOOKS[1],PATRON_LOOKS[2],LOOKS.nell,LOOKS.frankie,LOOKS.dermot];
    case4People.forEach((p,i)=>{
      const g=makeCharacter([0x675440,0x483649,0x933b31,0x253d47,0x926d37,0x2c514f,0x171823,0x473333,0x353440,0xe9dbb3][i],i===3||i===8?'cap':'none',0xc6a58b,styles[i]);
      root.add(g);p.actor=g;actors.push(g)
    });
    const sparkGeo=new T.SphereGeometry(.07,6,4);
    for(const item of [...case4Evidence,...CASE_004.hotspots,...case4People]){
      if(item.id==='table')continue;
      item.spark=put(new T.Mesh(sparkGeo,paint(item.person?0x87e2d3:item.trail?0xbbc5cd:0xffcb62,true)),0,0,0)
    }
    // All instance colors are immutable. The six local lights move between sockets.
    for(const {mat,geo,items} of batches.values()){
      const m=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
      m.receiveShadow=mat!==basic;m.castShadow=mat!==basic&&mat!==glass;
      root.add(m);
    }
    batches.clear();
    root.traverse(o=>{if((o.isMesh&&o.material!==riverMat&&o.material!==groundMat&&o.material!==asphaltMat&&o.material!==glass&&!o.isSkinnedMesh)||o.isPointLight)o.layers.enable(2)});
    const prompts=[...case4Evidence,...CASE_004.hotspots,...case4People];

    let prevX=Infinity,prevZ=Infinity,prevY=Infinity,lastMin=NaN;
    return (t,dt)=>{
      const {min,act,ended,held}=night,f=Math.min(1,Math.max(0,(min-50)/50)),high=act>=3;
      const head=high?-.84+1.04*Math.sqrt(f):-1.1+.23*Math.sin(t*.2);
      river.position.y=head;indicator.position.y=head+.56;
      drains.visible=high;drains.scale.y=.8+.35*Math.sin(6*t);
      flood.visible=f>.18;flood.position.y=ended&&!held?.61:Math.max(.012,(f-.17)*.32);
      night.flow+=(high?-1:1)*dt*(.94+.6*f);
      wakes.forEach((o,i)=>o.position.set((night.flow%42)+42*(i-3.5),head+.032,0));
      for(let i=0;i<boats.length;i++){
        const h=boats[i];h.position.y=head+.042*Math.cos(t*1.15+i);
        h.rotation.y=(high?pi*curve((t-night.turn)/5.2):0)+.045*Math.sin(t*.54+i);h.rotation.x=.023*Math.sin(t*1.5+i)
      }
      train.position.z=(t*12%290)-153;
      hands[0].rotation.z=-(min-11)*pi/360;hands[1].rotation.z=-(min-11)*pi/30;
      wheel.rotation.z=ended&&!held?pi*.37:0;
      boards.position.y=.077+(high?.09+.22*f+.042*Math.cos(t*1.7):0);boards.rotation.z=high?.017*Math.sin(t):0;
      miniature.position.y=.694+(act===4?.145*(.5+.5*Math.sin(t*.84)):0);
      waves4.position.set(sx+.38*Math.sin(t*1.15),miniature.position.y+.013,sz);
      gate4.position.y=act===4?.96+.21*Math.sin(t*.84):.96;
      spill.visible=flags.has('split');chairs.position.set(-45,0,act===1?38.23:39.31);chairs.visible=!high;
      candle.visible=high;soup.visible=high;dog.visible=boy.visible=high;servings.visible=!high;
      const wash=curve((min-50)/18);chalkLines.scale.y=Math.max(.02,1-wash);chalkLines.visible=monday.visible=wash<1;
      for(let i=0;i<evac.length;i++){
        const progress=curve((min-50-i*3)/16),x0=-49+i*11;
        const x=progress<.85?blend(x0,93,progress/.85):93;
        const z=progress<.85?27+i*.22:blend(27+i*.22,35,(progress-.85)/.15);
        evac[i].position.set(progress<1?x:85+(i%3)*6.4,.04,progress<1?z:38+Math.floor(i/3)*5.8);
      }
      if(high&&person4('dermot4').p[0]!==98)person4('dermot4').p=[98,35];
      const say=person4('sayle');

      for(const p of case4People){
        const [x,z]=p.p,g=p.actor,dist=Math.hypot(playerPos.x-x,playerPos.z-z);
        g.visible=dist<42&&level===p.floor&&available4(p);
        if(!g.visible)continue;
        g.position.set(x,p.floor*4.5+.04,z);
        g.rotation.y=dist<6?Math.atan2(playerPos.x-x,playerPos.z-z):z>0?pi:0;
        if(p===say&&act===4){
          const reach=night.modelStart==null?0:curve((t-night.modelStart)/1.7);
          g.userData.arms[0].rotation.x=-.67-.35*Math.sin(t*1.7)-reach*.46;
          g.rotation.x=reach*.18
        }
      }
      const glasses=exhibit4('specs').model;
      if(night.modelStart!==null){
        const u=curve((t-night.modelStart)/1.7);
        glasses.position.set(blend(-48,-51.8,u),.78+.48*u+.45*Math.sin(pi*u),blend(-40,-36.48,u))
      }else glasses.position.set(-48,.78,-40);
      for(const p of prompts){
        if(!p.spark)continue;
        const [x,z]=p.p;
        if(p.model&&p.id!=='chalk')p.model.visible=Math.hypot(x-playerPos.x,z-playerPos.z)<24&&level===0;
        p.spark.visible=available4(p)&&!filed(p.id)&&Math.hypot(x-playerPos.x,z-playerPos.z)<30&&level===(p.floor||0);
        if(p.spark.visible)p.spark.position.set(x,(p.floor||0)*4.5+(p.person?2.12:p.y||1.1)+.38+.057*Math.cos(2*t+x),z);
      }
      if(Math.hypot(prevX-playerPos.x,prevZ-playerPos.z,prevY-playerPos.y)>1.6||lastMin!==Math.floor(min)){
        prevX=playerPos.x;prevZ=playerPos.z;prevY=playerPos.y;lastMin=Math.floor(min);
        for(const a of lights)a.d=(a.x-prevX)**2+(a.y-prevY-1.6)**2+(a.z-prevZ)**2+(min>=a.cut?1e6:0);
        lights.sort((a,b)=>a.d-b.d);
        lampPool.forEach((light,i)=>{const a=lights[i];light.position.set(a.x,a.y,a.z);light.color.set(a.c);light.intensity=a.p*(1-curve((a.d-45)/210))});
        for(const m of signs)m.visible=Math.hypot(m.position.x-prevX,m.position.z-prevZ)<80;
      }
      for(const event of events)event()
    };
  }
  function available4(i){
    return !(i.id==='table'||(i.id==='bram'&&night.act<3)||(i.id==='vail'&&night.act<4)||(i.id==='chalk'&&night.washed))
  }
  function placeEvidenceMarker(c,n){
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:makeMarkerTexture(sable()?Math.min(16,n+1):n+1)}));
    m.scale.set(.24,.24,1);m.position.set(c.p[0],sable()?c.y+.37+(c.floor?4.5:0):docks()?c.y+.37:.35+(c.floor?FLOOR2:0),c.p[1]);
    markers.add(m);markerMeshes.push(m);m.visible=false;c.marker=m;if(c.cab)cabMarker=m;
  }

  function loadCase(i) {
    for(const c of CASE.clues)c.marker=null;
    CASE=CASES[i];
    CASE.interactions ||= [...CASE.clues,...CASE.hotspots,...CASE.people];
    if(i<2)prepareLaneShadows();
    // Detach inactive districts so the renderer also skips their world matrices.
    for(const g of [lane,port,riverCity]){
      g.visible=g===districtGroups[i];
      if(g.visible&&g.parent!==scene)scene.add(g);
      if(!g.visible&&g.parent===scene)scene.remove(g)
    }
    $('btn-plan').hidden=!sable();$('river-hud').hidden=true;
    document.body.classList.toggle('in-sable',sable());
    effects.isSable.value=sable();cloudPlane.scale.setScalar(sable()?2.7:1);
    scene.fog.density=sable()?.009:baseFogDensity;
    scene.fog.color.set(sable()?0x152931:0x06080d);scene.background.copy(scene.fog.color);
    if(sable())detail=Math.min(1,detail);
    resizeWeather();
    if(i===2&&!animatePort)animatePort=buildPort();
    for(const mesh of clueMeshes)mesh.visible=i===2;
    for(const c of CASE_003.clues)if(c.spark)c.spark.visible=i===2;
    lightningLight.shadow.needsUpdate=true;
    switchRain(i===2);
    velocity.set(0,0,0);bob=0;
    for(const k in keys)keys[k]=false;
    for(const m of markerMeshes){m.material.map.dispose();m.material.dispose()}
    markerMeshes.length=0;
    for(const c of CASE.clues)c.marker=null;
    $('board-lines').innerHTML=$('board-pins').innerHTML=$('ded-list').innerHTML='';
    $('prompt').style.display='none';

    CASE = CASES[i];
    [flags, deductions, examined].forEach(x => x.clear());
    [...tapeTimers, ...introTimers].forEach(clearTimeout);
    notes.length = tapeTimers.length = introTimers.length = 0;
    for (const k in witnessTrust) delete witnessTrust[k];
    CASE.people.forEach(p => { witnessTrust[p.id] = p.trust; });
    cassettePlayed = false; selectedPin = activeClue = near = null;
    body.visible = frankie.visible = dermot.visible = i === 0;
    elias.visible = clara.visible = i === 1;
    resetLift();
    refreshShadows();
    markers.clear();
    CASE.clues.forEach(placeEvidenceMarker);
    document.querySelector('#board-modal h3').textContent='Case 00'+(i+1)+' — Deduction Board';
    document.querySelector('#report-modal p').textContent=docks()?'Calder Slip Docks · Link three pairs to charge Lind. Establish time, weapon, cargo route and Rook’s whereabouts for a conviction.':'The captain is waiting by the rain-streaked glass. What goes into the official record for '+CASE.title+'?';
    $('notes').innerHTML = ''; $('notes').style.display = 'none';
    $('tape-transcript').textContent = '';
    if(sable())resetSable();
    else if(docks()){
      player.position.set(-15,.25,-20.5);camera.position.set(-16.2,4.6,-25.5);camera.lookAt(-12,1.55,-5);
    }
    else {player.position.set(0,0,14);camera.position.set(0,4.5,12);camera.lookAt(0,1.2,0)}
    updateStats();
  }
  loadCase(chosen);
  $('ov').removeAttribute('data-menu');$('ov').style.display='none';$('hud-top').style.visibility='visible';
  startIntro();startAmbient();
  if(!sable())toast('J · Sound desk     M · Mute');

  // Main loop
  let last = performance.now();
  function loop(now) {
    if(mode==='end'){if(document.pointerLockElement)document.exitPointerLock();return}
    requestAnimationFrame(loop);
    // Reading overlays cover the scene. Keep sound and the turntable running.
    if(sable()&&['map','inspect','board','report'].includes(mode)){
      const elapsed=Math.max(0,now-last);
      if(elapsed<(mode==='inspect'?33:90))return;
      last=now;
      if(document.pointerLockElement)document.exitPointerLock();
      if(mode==='inspect'&&turntableObj){
        if(activeClue?.art)turntableObj.rotation.y=.17*Math.sin(now*.00085);
        else turntableObj.rotation.z+=Math.min(.15,elapsed*.00065);
        turntableRenderer.render(turntableScene,turntableCam);
      }
      mixPosition();return;
    }
    try {
      const dt = Math.min(0.05, (now - last) / 1000);
      const weatherDelta=Math.min(.25,Math.max(0,(now-last)*.001));
      last = now;
      updatePlayer(dt);
      if(sable())tickSable(weatherDelta);else if(docks())animatePort(weatherTime,weatherDelta);else ambience(now);
      checkProximity();
      if(!sable())updateStats();else if(now-(night.lastHUD||0)>120){updateStats();night.lastHUD=now}
      // fans
      if (barFan1) barFan1.rotation.y += dt * 2.2;
      if (barFan2) barFan2.rotation.y += dt * 1.8;
      // train
      if (!sable()&&!docks()) {
        trainGroup.position.x += 12 * dt;
        if (trainGroup.position.x > 100) trainGroup.position.x = -100;
        updateTrain(dt);
      }
      // turntable spin
      if (mode === 'inspect' && turntableObj) {
        if(activeClue?.model)turntableObj.rotation.z+=dt*.64;else turntableObj.rotation.y+=dt*.8;
        turntableRenderer.render(turntableScene, turntableCam);
      }
      updateContactShadows();
      mixPosition();
      updateWeather(weatherDelta);
      drawInvestigation();
    } catch (err) {
      console.error('Loop error:', err);
    }
  }
  loop(last);

  // resize
  window.addEventListener('resize', () => {
    if(mode==='board')drawBoardLines();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    resizeWeather();
  });

  console.log('Harrow Lane ready.');
})().catch(err=>{
  console.error('Case initialization failed',err);
  const ov=document.getElementById('ov');ov.style.display='flex';ov.textContent='Could not open the case. '+err.message;
});