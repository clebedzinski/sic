/* ============================================================================================
   SIC exercise catalog (v0.8.0) - extra exercises, LOWER BODY: squats, lunges, step-ups, hinges and deadlifts, hips and glutes, hamstrings, quads, calves, ankles.
   X(family, implement, name, 'variations', { aka, m, s, t, r, k, g, mc, pos, tip, err, cues, easier, harder, ov })
   ov = an entry's own text. { own: 1, ... } means "do not borrow the family's tips and mistakes" (for a unique skill).
   Own-words instruction.
   ============================================================================================ */
(function (root) {
  'use strict';
  var C = root.SICCAT, X = C.X;

  // ---- squats on a box, offset stances, wide stances
  X('squat', 'bw', 'Box Squat', 'box', { aka: ['Box squat', 'Low box squat'], g: 'box', r: '8-15', t: 2, k: 'K1 H1 L1',
    pos: 'Put a sturdy box or bench behind you at a height where your thighs end up about level with the floor when you sit on it.',
    tip: 'Sit back onto the box under control, pause for a moment without relaxing your trunk, and stand up without rocking.',
    err: [['Dropping onto the box', 'It jars the spine and gives up the controlled lowering.', 'Lower slowly and touch the box lightly.'], ['Relaxing completely on the box', 'You lose tension and need a bounce to get up.', 'Stay tight while you pause on the box.']] });
  X('sleg', 'bw', 'Single-Leg Box Squat', 'box', { aka: ['Single-leg box squat'], g: 'box', t: 2, r: '5-10', pos: 'Stand in front of a box or bench with your back to it and sit down to it on one leg. The box caps your depth, so choose a height you can control.' });
  X('squat', 'bw', 'B-Stance Squat', 'bstance', { aka: ['B-stance squat'], t: 2, r: '8-12', k: 'K2 H1',
    pos: 'Stand with your feet staggered: the toes of the back foot level with the heel of the front foot and turned out slightly. Most of your weight stays on the front foot.',
    tip: 'The back foot is only a helper: if you feel it pushing hard, move more weight onto the front foot. Do all the reps on one side, then switch.' });
  X('squat', 'bw', 'Heel-Elevated Squat', 'heelup', { aka: ['Heel elevated full squat'], g: 'plate', t: 2, r: '8-15', m: 'QD:quads',
    pos: 'Stand with your heels on a small wedge, a flat plate or a firm board, about 2 to 3 centimetres high. Your toes stay on the floor.',
    tip: 'Raising the heels lets the knees travel forward more and keeps the torso more upright, which puts more work on the front of the thighs.' });
  X('squat', 'bw', 'Sumo Squat', 'sumo', { aka: ['Sumo squat'], t: 2, r: '8-15', s: 'GL:glutes,QD:adductors*.5',
    pos: 'Take a stance far wider than your shoulders with the toes turned out roughly 30 to 45 degrees, and keep each knee pointing the same way as its toes.',
    tip: 'A wide stance moves more of the work to the glutes and inner thighs. Keep your chest up and sit straight down between your feet.' });
  X('squat', 'db', 'Dumbbell Squat', '', { aka: ['Dumbbell squat'], pos: 'Hold a dumbbell in each hand at your sides, palms facing in, or hold one dumbbell at your chest.', t: 2 });
  X('squat', 'kb', 'Kettlebell Front Squat', 'front', { aka: ['Single Kettlebell Front Squat', 'Double Kettlebell Front Squat'], t: 2,
    pos: 'Hold the kettlebell (or two) in the rack position: the handle in your hand, the bell resting against the outside of your forearm and the front of your shoulder, your elbow tucked against your ribs.',
    tip: 'Keep your elbow against your ribs and your chest tall. One bell makes your trunk resist leaning to one side; two bells let you go heavier.' });
  X('legpress', 'mch', 'Machine Front Squat', 'front', { aka: ['Machine front squat'], mc: 'hack', t: 3 });
  X('legpress', 'mch', 'Reverse Hack Squat', 'reversehack', { aka: ['Reverse hack squat'], mc: 'hack', t: 3, s: 'GL:glutes,HM:hamstrings', pos: 'Face the backrest with your chest against the pad and your feet on the platform behind you.' ,
    tip: 'Facing the pad changes the angle so that the glutes and hamstrings work more than in a normal hack squat.' });
  X('legpress', 'mch', 'Single-Leg Press', 'one', { aka: ['One-Leg Press', 'One-leg press'], mc: 'legpress', t: 2, r: '8-12',
    tip: 'One leg at a time reveals which side is weaker; use about half of the weight you use for two legs, and keep your hips flat on the pad.' });
  X('squat', 'bw', 'Sissy Squat', 'sissy', { aka: ['Sissy squat'], t: 2, r: '6-12', k: 'K3 A1', s: '', g: '',
    ov: { own: 1,
      idea: 'A sissy squat is a bodyweight exercise that isolates the front of your thighs. You lean back as your knees travel far forward, so the quads work through a long range. It is demanding on the knees, so go slowly and hold on to something.',
      feel: 'You should feel your thighs burn. Any sharp pain at the front of the knee means stop.',
      steps: [
        'Stand with your feet close together and hold on to a sturdy post or a rail with one hand for balance.',
        'Lean your torso back as you bend your knees and let them travel forward over your toes. Rise onto the balls of your feet as you go down.',
        'Lower until your thighs are close to the floor or as far as you can control. Your body is a straight line from the knees to the shoulders.',
        'Pause briefly and then pull yourself back up, keeping your body in that straight line.'
      ],
      breathe: 'Breathe in as you go down and breathe out as you come up.',
      load: 'Start with a small range and slow reps with a hand holding on. Go deeper only as your knees accept it.',
      i: { set: ['Feet close together, one hand on a support, the body in one straight line from knees to head.'], steps: ['Lean back as the knees travel forward and the heels rise.', 'Go down only as far as you can control, then pull back up.'], cues: ['Straight line from knees to head', 'Slow', 'Hold on'] },
      a: { pos: 'The torso, hips and knees form one straight line that tilts back as the knees travel forward over the toes; the heels are raised.', path: 'The range is limited by knee comfort and quad strength; the ascent is a controlled pull by the quads with the line kept.', notes: ['It loads the knees in deep flexion with a long lever, so build the range slowly.'], prog: 'Increase the depth, then slow the lowering, then reduce the hand support.' },
      mist: [['Bending at the hips instead of leaning back', 'It turns into a regular squat and loses the quad isolation.', 'Keep the body in one straight line.'], ['Going too deep too early', 'The knee takes a lot of strain.', 'Build the range gradually.']],
      stop: ['Pain at the front of the knee or under the kneecap.'] } });
  X('sleg', 'bw', 'Skater Squat', 'skater', { aka: ['Skater squat', 'Glute dominant skater squat'], t: 2, r: '5-10',
    pos: 'Stand on one leg and reach the other leg behind you, with your torso leaning forward a little and your arms swinging forward for balance.',
    tip: 'Lower until your back knee gently touches (or just hovers over) the floor behind you, and stand back up on the front leg only.' });
  X('sleg', 'bw', 'Pistol Squat', '', { aka: ['Pistol squat', 'Pistol'], t: 3, r: '3-6', harder: ['Weighted Pistol Squat'], easier: ['Box Pistol Squat', 'Single-Leg Box Squat'],
    pos: 'Stand on one leg with the other leg held straight out in front of you and your arms reaching forward as a counterweight.' });
  X('sleg', 'bw', 'Box Pistol Squat', 'box', { aka: ['Box pistol squat'], g: 'box', t: 2, r: '4-8', tip: 'Sit back to a box low enough to challenge you, then stand up on one leg without pushing off the box.' });
  X('sleg', 'vest', 'Weighted Pistol Squat', 'weighted', { aka: ['Weighted pistol squat'], t: 3, r: '3-6' });
  X('sleg', 'sheet', 'Sheet Pistol Squat', 'sheet', { aka: ['Sheet pistol squat'], t: 2, r: '4-8',
    tip: 'Hold the sheet or towel (anchored to a pole) lightly for balance and as little help as you need. Reduce the pull over time.' });
  X('sleg', 'bw', 'Single-Leg Squat', '', { aka: ['Single-leg squat'], t: 2, r: '5-10', tip: 'Hold something steady at first and use a box to set the depth.' });
  X('sleg', 'db', 'Dumbbell Single-Leg Squat', '', { aka: ['Single-Leg Squat With Dumbbells'], t: 2, r: '5-10', tip: 'Hold a light dumbbell at your chest to counterbalance, and use a box or a rail for confidence.' });
  X('wallsit', 'bw', 'Wall Squat March', 'march', { aka: ['Wall squat march'], t: 1, r: '20-40s',
    pos: 'Take your wall-sit position first. Then lift one foot slightly off the floor and hold, then switch feet.',
    tip: 'Start with your hips higher than your knees. As you get stronger, lower to a 90 degree angle.' });
  X('jump', 'bw', 'Frogger', 'broad', { aka: ['Frogger'], r: '5-8', t: 2, s: 'GL:glutes,CF:calves,~hamstrings,~abs',
    ov: { own: 1,
      idea: 'A frogger is a jump forward from a deep squat. You swing your arms and explode up and out, land softly, and drop straight back into the deep squat. It trains explosive power in the legs.',
      steps: [
        'Stand with your feet about shoulder-width apart, then squat down until your thighs are about level with the floor, with your arms reaching forward.',
        'Swing your arms back and then quickly forward as you explode upward and forward, throwing your arms overhead.',
        'In the air, get ready to land with your knees and hips bent.',
        'Land softly in the deep squat position, with your knees in line with your toes, and hold your balance.',
        'Reset for a second and repeat for the reps on your plan.'
      ],
      breathe: 'Breathe in before the jump and breathe out as you take off.',
      load: 'Keep each set short, with a full rest between sets, on a firm and non-slip floor. Stop when your landings get loud.',
      i: { set: ['A clear, non-slip floor with plenty of space in front of you.'], steps: ['Start from a deep squat.', 'Swing the arms and explode up and forward.', 'Land softly in a squat and reset.'], cues: ['Arms back, arms up', 'Explode', 'Land soft', 'Reset'] },
      a: { pos: 'The starting squat position determines the launch: thighs level with the floor, chest tall.', path: 'A strong arm swing and triple extension launch the body about 60 degrees from the floor; the landing absorbs force in a deep squat.', tempo: 'Maximal effort on each jump, rest between jumps.', prog: 'Increase the distance, then use a box.' },
      mist: [['Landing stiff-legged', 'The knees and back take the shock.', 'Land in a squat with your knees and hips bending.'], ['Jumping while fatigued', 'Landings get sloppy.', 'Stop the set when jumps get slow.']],
      stop: ['Pain in the knee, the Achilles tendon or the heel.'] } });

  // ---- lunges and step-ups
  X('lunge', 'bw', 'Forward Lunge', '', { aka: ['Forward lunge', 'Forward Step Lunge', 'Lunge', 'Lunges'], t: 2, r: '8-12' });
  X('lunge', 'bw', 'Long-Step Lunge', 'long', { aka: ['Lunge With Long Step'], t: 2, r: '8-12', s: 'GL:glutes,HM:hamstrings,~adductors', pos: 'Step farther forward than for a normal lunge, so your front shin stays near vertical and your front knee does not travel far past your toes.', tip: 'A long step puts more of the work on the glutes and hamstrings of the front leg.' });
  X('lunge', 'smith', 'Smith Machine Lunge', '', { aka: ['Smith machine lunge'], t: 2, r: '8-12', pos: 'Stand with the bar across your upper back, and your front foot ahead of the bar, so that the bar travels straight up and down over your hips.' });
  X('lunge', 'bw', 'Deficit Reverse Lunge', 'reverse deficit', { aka: ['Deficit reverse lunge high', 'Deficit reverse lunge low'], g: 'box', t: 2, r: '6-10', pos: 'Stand with your front foot on a low step or plate (the deficit) and step back off it, so your back knee can travel lower than the floor level of the front foot.', tip: 'A low step adds range at the front hip and knee; start with a few centimetres and add height slowly.' });
  X('lunge', 'bw', 'Curtsy Lunge', 'curtsy', { aka: ['Curtsy lunge'], t: 2, r: '8-12', s: 'GL:glutes,GL:glute med and min*.5,~adductors', pos: 'Step one foot back and across behind you at a diagonal, as if curtsying, and sink down with your hips square.', tip: 'The cross-behind step puts a lot of work on the outer hip of the front leg; keep the front knee tracking in line with the toes.' });
  X('lunge', 'bw', 'Deficit Curtsy Lunge', 'curtsy deficit', { aka: ['Deficit curtsy lunge'], g: 'box', t: 2, r: '6-10', pos: 'Stand with your front foot on a low step and step back and across behind you at a diagonal.' });
  X('lunge', 'bw', 'Deficit Bulgarian Split Squat', 'bulgarian deficit', { aka: ['Deficit Bulgarian split squat'], g: 'bench,box', t: 2, r: '6-10', pos: 'Place your rear foot on a bench behind you and your front foot on a low step, so that your range is longer than a normal Bulgarian split squat.' });
  X('lunge', 'slider', 'Sliding Lunge', 'slide', { aka: ['Sliding lunge'], t: 2, r: '6-10', pos: 'Stand with one foot on a slider. Slide that foot back behind you as you bend the front knee, then pull it back in.', tip: 'The sliding foot gives only a little help: keep most of your weight on the front leg.' });
  X('lunge', 'slider', 'Sliding Kneeling Lunge', 'slide kneeling', { aka: ['Sliding kneeling lunge'], t: 2, r: '6-10', pos: 'Start kneeling with a slider under the front foot. Slide the front foot forward into a lunge and use your front leg to pull yourself back.' });
  X('lunge', 'bw', 'Duck Walk', 'duck', { aka: ['Duck walk'], t: 2, r: '10-20', k: 'K3 H2 A1', pos: 'Start in a low lunge with your hands pressed together in front of you.',
    ov: { own: 1,
      idea: 'A duck walk is a walking lunge that stays low. You pull the front leg through, bringing your knee down as the back leg comes forward, without standing up between steps. It builds strength and stability in the hips and thighs in deep positions.',
      steps: [
        'Start in a lunge position with your hands pressed together in front of your chest.',
        'Pull with the front leg and bring your knee down as you move forward, then lift the back leg forward and around, until you are in a lunge with the other leg in front.',
        'Stay low as you keep going, switching legs on each step, rising only as much as you need to bring the back leg through.',
        'Keep your chest up and your front foot flat on the floor on every step.',
        'Walk for the distance on your plan, then stand up carefully.'
      ],
      breathe: 'Breathe steadily; do not hold your breath.',
      load: 'Start with 5 to 10 metres of slow, controlled steps. It is a hard exercise for the thighs, so rest between sets.',
      i: { set: ['A clear path of 5 to 10 metres, with your hands together and your chest up.'], steps: ['Stay in a low lunge position as you walk.', 'Pull the front leg back under you as the back leg comes around and forward.', 'Keep the front foot flat and the torso tall.'], cues: ['Stay low', 'Chest up', 'Front foot flat', 'Slow steps'] },
      a: { pos: 'A deep lunge with an upright torso and the hands together in front of the chest.', path: 'Move forward without rising: the hips stay low, so the lunge becomes a continuous deep-range effort.', prog: 'Increase the distance, or add a weight held at your chest.' },
      mist: [['Rising up between steps', 'It turns into a normal walking lunge and loses the deep-range work.', 'Stay low through the whole walk.'], ['Letting the front knee collapse inward', 'The knee twists.', 'Keep the front knee in line with your toes.']],
      stop: ['Pain at the front of the knee or in the hip.'] } });
  X('sidelunge', 'bw', 'Side Lunge', '', { aka: ['Side lunge', 'Lateral Lunge', 'Lateral lunge'], t: 2, r: '8-12' });
  X('sidelunge', 'slider', 'Sliding Side Lunge', 'slide', { aka: ['Sliding side lunge'], t: 2, r: '6-10', pos: 'Stand with one foot on a slider. Slide that foot out to the side and sit back into the other hip, then pull the foot back in.' });
  X('sidelunge', 'bw', 'Cossack Squat', 'cossack', { aka: ['Cossack squat'], t: 2, r: '6-10', k: 'K2 H3 A2', pos: 'Stand with your feet about twice shoulder-width apart and your toes turned out slightly. Shift to one side and sink into a deep squat on that leg while the other leg stays straight with the foot flat or the toes lifted.',
    tip: 'This takes hip and ankle mobility. Go only as deep as you can with the working heel down and hold something for balance at first.' });
  X('stepup', 'bw', 'Box Step-Up', '', { aka: ['Box Step-Up', 'Box Step Up'], g: 'box', t: 2, r: '8-12' });
  X('stepup', 'bw', 'High Step-Up', 'high', { aka: ['High step-up'], g: 'box', t: 2, r: '6-10', pos: 'Use a box that puts your thigh above level when your foot is on top of it, so the hip has to work through a larger range.', tip: 'A higher box moves more work to the glutes; keep the pelvis level and push through the box foot only.' });
  X('stepup', 'bw', 'Glute-Dominant Step-Up', 'glute', { aka: ['Glute dominant step-up'], g: 'box', t: 2, r: '6-10', s: 'QD:quads', m: 'GL:glutes', pos: 'Use a higher box and lean your torso forward a little as you step up, so the hip does more of the work.' });
  X('stepup', 'partner', 'Partner-Assisted High Step-Up', 'high partner', { aka: ['Partner-assisted high step-up'], g: 'box', t: 2, r: '6-10', pos: 'Your partner stands next to you and lightly holds your hand or forearm for balance, or gives a small lift under your arm.' });
  X('stepup', 'bw', 'Step-Down', 'down', { aka: ['Step-down'], g: 'box', t: 1, r: '8-12', m: 'QD:quads',
    ov: { own: 1,
      idea: 'A step-down is the lowering half of a step-up: you stand on a box on one leg and slowly lower your other foot toward the floor by bending the standing knee. It builds control and strength in the thigh and hip.',
      steps: [
        'Stand on the edge of a box or step on one leg, with the other foot hanging off the side. Hold on to something for balance if you need to.',
        'Slowly bend the knee of your standing leg and sit your hips back, lowering your free foot toward the floor.',
        'Lightly tap the floor with your heel (do not put weight on it).',
        'Press through the standing foot to return to the top.',
        'Do all the reps on one leg, then switch.'
      ],
      breathe: 'Breathe in as you lower and breathe out as you rise.',
      load: 'Start with a low step (10 to 15 cm) and slow reps per leg. Use a taller step as you get stronger.',
      i: { set: ['Standing foot flat on the box, pelvis level, a rail or wall within reach.'], steps: ['Lower slowly for 3 seconds, keeping the knee over the toes.', 'Tap the floor lightly and rise.'], cues: ['Slow lowering', 'Knee over toes', 'Hips level', 'Tap, do not rest'] },
      a: { pos: 'The standing leg is fully on the box with the pelvis level; the free leg is held in front or beside you.', path: 'The knee and hip bend together under control, and the pelvis stays level while the free heel travels to the floor.', prog: 'Increase the box height, slow the lowering or add a light weight.' },
      mist: [['Dropping quickly', 'The knee takes the shock.', 'Lower slowly.'], ['Letting the knee fall inward', 'The knee twists.', 'Keep it over your second toe.']],
      stop: ['Pain in the knee or the front of the hip.'] } });

  // ---- hinges and deadlifts
  X('hinge', 'bb', 'Good Morning', 'goodmorning', { aka: ['Good-Morning', 'Good Mornings', 'Straight-Leg Good-Morning', 'Bent-Leg Good-Morning', 'Barbell Good Morning'], g: 'rack', t: 3, r: '6-10',
    pos: 'Rest the bar across your upper back as for a back squat (on the muscle, not on the bone of your neck), step back from the rack and set your feet hip-width apart with your knees slightly bent.',
    tip: 'Push your hips back until your torso is nearly parallel to the floor or until your hamstrings stop you. Keep a flat back and light weights, as the bar sits far from the hips.' });
  X('hinge', 'bb', 'Stiff-Leg Deadlift', 'stiff', { aka: ['Stiff-Legged Deadlift', 'Barbell Stiff-Legged Deadlift', 'Stiff Leg Deadlift', 'Barbell Stiff-Leg Deadlift'], t: 3, r: '6-10',
    pos: 'Stand with your knees only slightly bent (less than for a Romanian deadlift), hold the bar at your thighs and let it slide down your legs as you hinge.',
    tip: 'Keep the knees almost straight and stop when your hamstrings reach full stretch; a round back is a sign you have gone too far.' });
  X('hinge', 'db', 'Dumbbell Stiff-Leg Deadlift', 'stiff', { aka: ['Dumbbell Stiff-Legged Deadlift', 'Dumbbell stiff-leg deadlift'], t: 3, r: '8-12' });
  X('hinge', 'mch', 'Machine Stiff-Leg Deadlift', 'stiff', { aka: ['Machine Stiff-Legged Deadlift'], mc: 'deadlift', t: 2, r: '8-12' });
  X('deadlift', 'bb', 'Sumo Deadlift', 'sumo', { aka: ['Sumo-Style Deadlift', 'Sumo deadlift'], t: 3, r: '3-6', s: 'GL:glutes,QD:quads,HM:hamstrings,QD:adductors*.5',
    pos: 'Stand with your feet wide and your toes turned out, and grip the bar inside your knees with your arms straight down. Keep your chest up and push your knees out over your toes.',
    tip: 'A wide stance shortens the range and puts more work on the legs and hips; push the floor apart as you lift.' });
  X('deadlift', 'mch', 'Machine Deadlift', '', { aka: ['Machine deadlift', 'Machine Lift'], mc: 'deadlift', t: 2, r: '6-10' });
  X('deadlift', 'bb', 'Rack Pull', 'rack', { aka: ['Rack pull'], g: 'rack', t: 3, r: '3-6', pos: 'Set the bar on the safety pins of a rack at about knee height, and pull from there to a standing position.',
    tip: 'The shorter range lets you handle more weight and focuses on the top half of the deadlift: the upper back and the hip lockout.' });
  X('deadlift', 'kb', 'Single-Kettlebell Deadlift', 'one', { aka: ['Single Kettlebell Deadlift With One Hand, Outside Legs (Suitcase Deadlift)', 'Single Kettlebell Deadlift With One Hand, Inside Legs', 'Single Kettlebell Deadlift, Inside Legs', 'Suitcase Deadlift'], t: 2, r: '6-10',
    pos: 'Stand with the kettlebell on the floor beside one foot (a suitcase deadlift) or between your feet, and grip the handle with one hand. Keep your shoulders level.',
    tip: 'One bell makes your trunk resist leaning to the side; do all your reps on one side and then switch.' });
  X('deadlift', 'kb', 'Double Kettlebell Deadlift', 'double', { aka: ['Double Kettlebell Deadlift, Inside Legs', 'Double Kettlebell Deadlift, Outside Legs'], t: 3, r: '5-8', pos: 'Stand with a kettlebell on each side of your feet (or both between your feet) and grip a handle in each hand.' });
  X('deadlift', 'kb', 'Kickstand Deadlift', 'kickstand', { aka: ['Kickstand deadlift'], t: 2, r: '6-10', pos: 'Stand with one foot slightly behind the other, only the ball of the back foot touching the floor, with the kettlebell beside your front foot. Most of your weight stays on the front leg.', tip: 'The back foot is just a helper; keep most of the weight on the front leg and do all the reps on one side.' });
  X('hinge', 'kb', 'Single-Leg Kettlebell Romanian Deadlift', 'sleg', { aka: ['Single-Leg Deadlift With Single Kettlebell', 'Single-Leg Kettlebell Romanian Deadlift'], t: 2, r: '6-10', k: 'L2 H2 K1 A1', pos: 'Hold a kettlebell in the hand opposite your standing leg (or in the same hand for an easier balance). Hinge forward as your free leg lifts behind you.' });
  X('hinge', 'kb', 'Single-Leg Deadlift With Double Kettlebells', 'sleg double', { aka: ['Single-Leg Deadlift With Double Kettlebells'], t: 2, r: '6-10', k: 'L2 H2 K1 A1' });
  X('hinge', 'kb', 'Floor Single-Leg Kettlebell Deadlift', 'sleg', { aka: ['Floor Single-Leg Deadlift With Single Kettlebell', 'Floor Single-Leg Deadlift With Double Kettlebells'], t: 2, r: '5-8', k: 'L2 H2 K1 A1', pos: 'Set the kettlebell on the floor in front of you and touch it down (or tap it) at the bottom of every rep. It gives you a clear target for the depth.' });
  X('hinge', 'bw', 'Reaching Single-Leg Romanian Deadlift', 'sleg', { aka: ['Reaching single-leg Romanian deadlift with knee'], t: 2, r: '6-10', pos: 'Stand on one leg with a soft knee and reach your hands toward the floor as your other leg lifts behind you; bring that knee forward to start the next rep.' });
  X('hinge', 'bw', 'Single-Leg Deadlift With Eyes Closed', 'sleg', { aka: ['Single-Leg Deadlift With Eyes Closed'], t: 2, r: '5-8', tip: 'Closing your eyes takes away a lot of your balance information, so it trains the small stabilisers of the foot, ankle and hip. Practise near a wall and have it clear of hazards.' });
  X('hinge', 'bw', 'Braced Hip Airplane', 'sleg', { aka: ['Braced hip airplane'], g: '', t: 1, r: '5-8', m: 'GL:glutes', s: 'GL:glute med and min,HM:hamstrings,~abs', k: 'H2 L1',
    ov: { own: 1,
      idea: 'A braced hip airplane trains the hip to rotate in and out while you balance on one leg. You hinge forward with one hand braced against a wall, then turn the hip of the standing leg inward and outward by rotating your raised foot. It builds control and range in the hip joint.',
      feel: 'You should feel your hip and glute of the standing leg working to steer the rotation. Keep the movement slow.',
      steps: [
        'Stand facing a wall about an arm-length away, with one hand on the wall for support. Stand on one leg with a soft knee.',
        'Hinge forward at the hip until your torso and your raised back leg make a straight line, like a single-leg Romanian deadlift. Your pelvis faces the floor.',
        'Turn your raised foot so that your toes point in toward the standing leg, which rotates the standing hip inward. Then turn it so that your toes point up and out, which rotates the standing hip outward.',
        'Move slowly through the range you can control while keeping your back flat.',
        'Do the reps, then switch sides.'
      ],
      breathe: 'Breathe steadily; do not hold your breath.',
      load: 'Use only body weight. Do slow rotations each way on each side.',
      i: { set: ['One hand on the wall, soft knee on the standing leg, the back flat and in line with the raised leg.'], steps: ['Hinge into a single-leg Romanian deadlift position.', 'Rotate the standing hip in and out by turning the raised foot.', 'Keep your back flat and move slowly.'], cues: ['Hinge, then rotate', 'Back and leg in a line', 'Slow'] },
      a: { pos: 'A single-leg hinge bottom position with a wall for bracing. The torso and the raised leg form one line.', path: 'The pelvis rotates over the standing femur in both directions: this trains internal and external rotation range under control.', notes: ['The wall lets you spend your effort on the rotation instead of balance.'], prog: 'Move the wall support further away, or remove it.' },
      mist: [['Letting the back round', 'The spine takes the movement the hip should do.', 'Keep a flat back and a smaller range.'], ['Turning the whole torso instead of the hip', 'It becomes a trunk twist.', 'Keep the pelvis in a hinge and rotate only the hip.']],
      stop: ['Pain in the hip joint or the groin.'] } });
  X('legcurl', 'mch', 'Glute-Ham Raise', 'ghr', { aka: ['Glute Ham Raise', 'Glute-Ham Raise', 'Glute-ham raise'], mc: 'ghr', t: 2, r: '5-10', s: 'GL:glutes,BK:erectors,~calves', k: 'K2 L2 H1',
    ov: { own: 1,
      idea: 'A glute-ham raise uses a special bench that holds your feet and supports your thighs, so you can lower your body forward and raise it again using your hamstrings and glutes. It is a very strong exercise for the whole back of the legs and the hips.',
      feel: 'You should feel your hamstrings and glutes working through the whole range. It is demanding, so start with a small range.',
      steps: [
        'Adjust the machine so that your feet are held firmly against the plate, your knees sit just behind the pad and your hips are free to bend.',
        'Kneel on the pad with your body upright, one straight line from knees to head, and your arms crossed on your chest.',
        'Lower your torso forward by bending at the hips (not the back), until your body is horizontal or as low as you can control.',
        'Curl yourself back up by pulling with your hamstrings and squeezing your glutes, until your body is straight again.',
        'Keep your back flat and your head in line with your spine throughout.'
      ],
      breathe: 'Breathe in as you lower and breathe out as you rise.',
      load: 'Start with a short range and just a few reps, using a band or your hands on the floor to help if needed. Add reps or range gradually.',
      i: { set: ['Feet firmly against the plate, knees just behind the pad, the hips free, the arms crossed on the chest.'], steps: ['Lower by hinging at the hips with a flat back.', 'Rise by squeezing the hamstrings and glutes until the body is straight.', 'Stop at a straight line; do not arch past it.'], cues: ['Hinge at the hips', 'Flat back', 'Curl up with the hamstrings', 'Straight line at the top'] },
      a: { pos: 'Place the knees so that the thigh pad sits just above them and the hips are free; the body is straight from knee to head.', path: 'Lowering is hip flexion with the knees extending slightly; the return combines knee flexion with hip extension. Use the shortest lever that you can control and extend it as you get stronger.', notes: ['Holding a plate at the chest or a band for assistance changes the difficulty.'], prog: 'Increase range, then reps, then add weight at the chest.' },
      mist: [['Rounding the back as you come up', 'The spine takes the work.', 'Keep a flat back and use less range.'], ['Dropping fast', 'The hamstrings take a sudden load.', 'Lower slowly.']],
      stop: ['A sudden pull or sharp pain in the back of the thigh.'] } });

  // ---- back extensions and reverse hypers
  X('backext', 'bw', 'Reverse Hyperextension', 'reversehyper', { aka: ['Reverse hyper', 'Reverse Hyper', 'Stability Ball Reverse Back Extension', 'Reverse hyperextension'], m: 'GL:glutes', s: 'HM:hamstrings,BK:erectors', t: 1, r: '10-15', k: 'L1 H1',
    ov: { own: 1,
      idea: 'A reverse hyper lifts your legs up behind you while your upper body rests on a bench (or a ball). It trains the glutes, hamstrings and lower back without loading the spine.',
      feel: 'You should feel your glutes and hamstrings lifting the legs. Keep the movement smooth.',
      steps: [
        'Lie face down on a bench (or over a stability ball) with your hips at the edge and your legs hanging down. Hold on to the bench or the ball with your hands.',
        'Squeeze your glutes and lift your legs up behind you until they are in line with your body.',
        'Hold for a second at the top without arching your lower back.',
        'Lower your legs slowly to the starting position.',
        'Repeat for the reps on your plan.'
      ],
      breathe: 'Breathe out as you lift your legs and breathe in as you lower.',
      load: 'Start with steady reps and no weight. Add ankle weights or a light dumbbell between your feet when it is easy.',
      i: { set: ['Hips at the edge of the bench, the hands holding on, the legs together and straight.'], steps: ['Squeeze your glutes and lift your legs to the line of your body.', 'Lower under control and do not swing.'], cues: ['Squeeze the glutes', 'Legs in line', 'No swinging', 'Slow lowering'] },
      a: { pos: 'Hips right at the edge of the bench, the torso still and supported; a posterior pelvic tilt at the start.', path: 'The legs travel through hip extension to the line of the torso; lifting beyond this hyperextends the lower back without any benefit.', tempo: 'A 1 to 2 second lift and a 2 to 3 second lowering.', prog: 'Add light ankle weights, or use bent legs and straight legs variations.' },
      mist: [['Swinging the legs up with momentum', 'The lower back takes the load.', 'Lift smoothly and lower slowly.'], ['Lifting the legs far above the body', 'The lower back overextends.', 'Stop when the legs are in line with the torso.']],
      stop: ['Pain in the lower back.'] } });
  X('backext', 'bw', 'Bent-Leg Reverse Hyper', 'reversehyper bent', { aka: ['Bent-leg reverse hyper', 'Bent to straight-leg reverse hyper'], m: 'GL:glutes', s: 'HM:hamstrings,BK:erectors', t: 1, r: '10-15', tip: 'Bend your knees to about 90 degrees as you lift, which shortens the lever and puts more work on the glutes. As it gets easier, straighten the legs as you go up.' });
  X('backext', 'bw', 'Frog Reverse Hyper', 'reversehyper frog', { aka: ['Frog reverse hyper'], m: 'GL:glutes', s: 'HM:hamstrings,BK:erectors', t: 1, r: '10-15', tip: 'Press the soles of your feet together and let your knees fall out to the sides as you lift your legs. This lowers the hamstring work and puts more on the glutes.' });
  X('backext', 'bw', 'Spread-Eagle Reverse Hyper', 'reversehyper spread', { aka: ['Spread-eagle reverse hyper'], m: 'GL:glutes', s: 'HM:hamstrings,BK:erectors', t: 1, r: '10-15', tip: 'Keep your legs wide apart and straight as you lift them. A wide leg position brings more of the outer glutes into the work.' });
  X('backext', 'bw', 'Bent-Leg Back Extension', 'bentleg', { aka: ['Bent-leg back extension', 'Glute-Dominant Back Extension', 'Glute dominant back extension'], m: 'GL:glutes', s: 'BK:erectors,HM:hamstrings', t: 1, r: '10-15', tip: 'Turn your toes out and bend your knees slightly, and think of lifting with the glutes. Stop when your body is straight.' });
  X('backext', 'bw', 'Single-Leg Prisoner Back Extension', 'one prisoner', { aka: ['Single-leg prisoner back extension'], t: 1, r: '8-12', tip: 'Lace your hands behind your head ("prisoner" position) and do the lift with only one foot anchored, keeping your hips level.' });
  X('backext', 'partner', 'Partner-Assisted Back Extension', 'partner', { aka: ['Partner-assisted back extension'], t: 1, r: '10-15', pos: 'Lie face down with your hips on a bench or the floor edge and your partner holding your ankles firmly.' });
  X('backext', 'bw', 'Back Extension Press-Up', 'pressup', { aka: ['Back Extension Press-Up', 'Cobra Press-Up'], t: 1, r: '8-12', k: 'L1',
    ov: { own: 1, idea: 'A press-up lifts your chest off the floor by pressing through your hands while your hips stay down. It gently strengthens and stretches the spine extensors.',
      steps: ['Lie face down with your hands flat on the floor next to your lower ribs and your legs straight.', 'Press through your hands and lift your chest, keeping your hips on the floor and your neck long.', 'Rise only as high as is comfortable, with your lower back relaxed and your glutes soft.', 'Pause for a second and lower slowly.'],
      breathe: 'Breathe in as you lift and breathe out as you lower.', load: 'Do slow reps. Stop short of any pinching in the lower back.',
      i: { set: ['Hands beside the lower ribs, hips on the floor, neck long.'], steps: ['Press the chest up with the arms, with the hips staying down.', 'Pause and lower slowly.'], cues: ['Hips down', 'Neck long', 'Gentle'] }, a: { pos: 'A relaxed trunk with the hips flat on the floor.', path: 'Lumbar extension through a comfortable range, driven by the arms and assisted by the back muscles.' },
      mist: [['Forcing the range with the arms', 'The lower back is pinched.', 'Lift only as far as it feels comfortable.']], stop: ['Pinching or sharp pain in the lower back.'] } });
  X('backext', 'bw', 'Prone Hover', 'hover', { aka: ['Prone hover'], t: 1, r: '15-30s', m: 'BK:erectors', s: 'BK:upper traps,BK:mid-back,SH:rear delts,GL:glutes',
    ov: { own: 1, idea: 'A prone hover is a hold lying face down, with your arms, chest and legs lifted off the floor. It strengthens the muscles along your spine, your upper back and the backs of your shoulders.',
      steps: ['Lie face down with your arms by your sides, palms facing the floor, and your legs straight.', 'Squeeze your glutes and lift your chest, arms and legs a few inches off the floor. Keep your head in line with your spine.', 'Rotate your arms so that your palms turn from facing the floor to facing outward as you lift, and draw your shoulder blades together.', 'Hold for the time on your plan, breathing steadily.', 'Lower slowly to the floor.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with a short hold and add a little time at a time.',
      i: { set: ['Face down, arms by your sides, legs straight, forehead near the floor.'], steps: ['Lift the arms, chest and legs a few inches.', 'Rotate the palms outward and squeeze the shoulder blades together.', 'Hold and breathe.'], cues: ['A few inches only', 'Squeeze the glutes', 'Neck long'] },
      a: { pos: 'A neutral neck with the head in line with the spine; glutes and spinal erectors working together.', path: 'The shoulders rotate from internal to external rotation as the arms lift; the range is small.' },
      mist: [['Craning the neck up', 'It strains the neck.', 'Keep the head in line with your spine.'], ['Lifting too high', 'It pinches the lower back.', 'Lift only a few inches.']], stop: ['Pain in the lower back or the neck.'] } });
  X('backext', 'bw', 'Lumbar Hyperextension With Alternating Arm and Leg Raises', 'alt', { aka: ['Lumbar Hyperextension With Alternating Arm and Leg Raises', 'Alternating Arm and Leg Raise'], t: 1, r: '10-15', m: 'BK:erectors', s: 'GL:glutes,SH:rear delts',
    tip: 'Lie face down with your arms stretched out, and lift one arm and the opposite leg at the same time, lowering them slowly before you switch.' });

  // ---- hips and glutes
  X('bridge', 'bw', 'Single-Leg Glute Bridge', 'one', { aka: ['Single-leg glute bridge', 'Single Leg Glute Bridge'], t: 2, r: '8-15', pos: 'Lie on your back with one foot flat on the floor and the other leg lifted and straight (or the knee pulled toward your chest).', tip: 'Keep your hips level: if one side drops, bring the lifted leg lower or use two legs.' });
  X('bridge', 'bw', 'Single-Leg Straight-Leg Bridge', 'one straight', { aka: ['Single-leg straight-leg bridge'], t: 2, r: '8-12', pos: 'Lie on your back with one leg bent and the foot flat and the other leg straight out in the air, in line with the lifted hips.' });
  X('bridge', 'bw', 'Feet-Elevated Glute Bridge', 'feetup', { aka: ['Feet-elevated glute bridge'], g: 'box', t: 2, r: '10-15', pos: 'Put your heels on a bench or a low box and lift your hips from there. The raised feet make the range longer and the exercise harder.' });
  X('bridge', 'bw', 'Single-Leg Foot-Elevated Glute Bridge', 'one feetup', { aka: ['Single-leg foot-elevated glute bridge'], g: 'box', t: 2, r: '6-12' });
  X('bridge', 'bw', 'B-Stance Glute Bridge', 'bstance', { aka: ['B-stance glute bridge'], t: 2, r: '8-12', pos: 'Place one foot flat and the other foot a half step behind it, with only the toes touching, so that most of the work stays on the front leg.' });
  X('bridge', 'bw', 'Bridge With Leg Kick', 'kick', { aka: ['Bridge With Leg Kick'], t: 2, r: '8-12', pos: 'Lift into a bridge, then extend one leg straight out and kick it up a little, keeping your hips level, then lower it and switch.' });
  X('bridge', 'vest', 'Weighted Bridge With Leg Kick', 'kick weighted', { aka: ['Weighted Bridge With Leg Kick'], t: 2, r: '8-12' });
  X('bridge', 'bw', 'Frog Pump', 'frog', { aka: ['Frog pump'], t: 1, r: '15-25', pos: 'Lie face-up with your feet touching sole to sole and your knees dropped open to the sides, like a frog.', tip: 'This foot position takes the quads out of it so the glutes do more; the short range lets you move quickly and feel the burn.' });
  X('bridge', 'ball', 'Stability Ball Bridge to Curl', 'curl', { aka: ['Stability Ball Bridge to Curl'], t: 2, r: '8-12', s: 'HM:hamstrings,~abs', pos: 'Lie on your back with your heels on top of a stability ball. Lift your hips into a bridge, then pull the ball toward your butt by bending your knees.', tip: 'Keep your hips high through the whole curl; if they drop, you have gone too far.' });
  X('hipthrust', 'bw', 'Single-Leg Hip Thrust', 'one', { aka: ['Single-leg hip thrust'], g: 'bench', t: 2, r: '8-12' });
  X('hipthrust', 'partner', 'Partner Hip Thrust', 'partner', { aka: ['Partner hip thrust'], g: 'bench', t: 2, r: '8-12', pos: 'Your partner sits on your hips (or holds a weight on them) while you thrust. Choose a load that you can control.' });
  X('hipthrust', 'bw', 'B-Stance Hip Thrust', 'bstance', { aka: ['B-stance hip thrust'], g: 'bench', t: 2, r: '8-12' });
  X('hipthrust', 'bw', 'Shoulder-and-Feet-Elevated Hip Thrust', 'feetup', { aka: ['Shoulder-and-feet-elevated hip thrust'], g: 'bench,box', t: 2, r: '8-12', pos: 'Put your shoulders on one bench and your feet on another, so that your hips can drop lower than the benches. This gives a longer range than a normal hip thrust.' });
  X('hipthrust', 'bw', 'Single-Leg Shoulder-and-Feet-Elevated Hip Thrust', 'feetup one', { aka: ['Single-leg shoulder-and-feet-elevated hip thrust'], g: 'bench,box', t: 3, r: '5-10' });
  X('hipthrust', 'bw', 'Gluteus Medius Hip Thrust', 'med', { aka: ['Gluteus medius hip thrust'], g: 'bench', t: 1, r: '8-15', m: 'GL:glute med and min', s: 'GL:glutes',
    ov: { own: 1, idea: 'A gluteus medius hip thrust is a one-sided hip thrust with the working leg crossed over the other, which moves more of the work to the muscles on the outside of the hip.',
      steps: ['Set your upper back on a bench as for a hip thrust, with both feet flat and your knees bent.', 'Cross one ankle over the other knee and keep it there.', 'Drive through the foot that is on the floor and lift your hips until your body is in a straight line, letting the hip of the working side tilt up a little.', 'Hold the top for a second and lower slowly.', 'Do all the reps on one side and then switch.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Start with body weight and steady reps on each side. Make it harder with a weight on your hips.',
      i: { set: ['Upper back on the bench, one foot planted, the other ankle on the opposite knee.'], steps: ['Drive through the planted foot and lift the hips.', 'Let the working hip tilt up slightly and squeeze the outer hip.', 'Lower under control.'], cues: ['Tilt up and squeeze', 'Planted foot pushes', 'Slow lowering'] },
      a: { pos: 'A figure-4 leg position loads the working hip into an adducted position that the glute medius must lift out of.', path: 'The hips rise to full extension; the pelvis tilts slightly toward the working side at the top.' },
      mist: [['Twisting the pelvis too much', 'The lower back takes over.', 'Keep your ribs down and tilt only slightly.']], stop: ['Pain in the lower back or the hip.'] } });
  X('hipabd', 'bw', 'Hip Hike', 'hike', { aka: ['Hip hike'], g: 'bench', t: 1, r: '8-15',
    ov: { own: 1, idea: 'A hip hike is an easier version of the gluteus medius hip thrust. You tilt (hike) one hip up without lifting your leg, using the muscles on the outside of the hip.',
      steps: ['Set up as for the gluteus medius hip thrust, with your upper back on a bench and the opposite ankle crossed over the knee.', 'Let the hip of the planted leg drop slightly toward the floor.', 'Tilt that hip up as far as you can without letting your legs come apart.', 'Hold briefly and lower slowly.'],
      breathe: 'Breathe steadily.', load: 'Do slow reps per side with no weight.',
      i: { set: ['Same setup as the gluteus medius hip thrust.'], steps: ['Lower the hip slightly and then hike it up, keeping your legs together.', 'Pause and lower slowly.'], cues: ['Hike the hip', 'Legs together', 'Slow'] }, a: { pos: 'The movement is hip abduction of the planted hip with the thighs staying together.', path: 'A small tilt of the pelvis; all the movement comes from loading the hip into adduction and then abducting.' },
      mist: [['Pushing through the lower back', 'The back, not the hip, does the work.', 'Keep your ribs down.']], stop: ['Pain in the lower back or hip.'] } });
  X('glutekick', 'bw', 'Quadruped Leg Swing', 'swing', { aka: ['Quadruped leg swing'], g: 'bench', t: 1, r: '10-15', tip: 'Kneel on a bench on one knee with your hands on the bench. Keep a slight bend in the knee of the working leg (about 30 degrees) and swing it back, squeezing the glute, with a braced core so that your lower back does not arch.' });
  X('glutekick', 'bw', 'Bent-Over Kickback Pulse', 'pulse', { aka: ['Bent-over kickback pulse'], t: 1, r: '15-25', tip: 'Lean on a box or an upright frame, stand on one leg and swing the other leg back only through the last eighth of its range, pulsing while you squeeze the glute.' });
  X('hipabd', 'bw', 'Fire Hydrant', 'hydrant', { aka: ['Fire hydrant', 'Extra-range fire hydrant', 'Extra-Range Fire Hydrant'], t: 1, r: '10-20',
    ov: { own: 1, idea: 'A fire hydrant lifts one knee out to the side from a hands-and-knees position, like a dog at a hydrant. It trains the glutes and the muscles that turn the hip outward.',
      steps: ['Get on your hands and knees, with your shoulders stacked over your hands and your hips over your knees.', 'Shift your weight over the planted leg and keep your back flat.', 'Lift one knee out to the side as high as you can, keeping the knee bent at 90 degrees.', 'Hold briefly, then return to the start. Do all the reps on one side and switch.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Do slow reps per side. Add a band above your knees to make it harder.',
      i: { set: ['Hands under the shoulders, knees under the hips, a flat back.'], steps: ['Shift your weight over the planted leg and lift the other knee out to the side.', 'Keep the pelvis still and the back flat.', 'Lower slowly.'], cues: ['Knee out, not up and back', 'Hips still', 'Flat back'] },
      a: { pos: 'A neutral spine with the weight shifted over the planted hip.', path: 'Abduction and external rotation of the hip; lift only as far as the pelvis stays still.', prog: 'Add a band, or hold a pause at the top.' },
      mist: [['Rolling the pelvis open', 'The back, not the hip, does the lifting.', 'Keep your hips square and the back flat.']], stop: ['Pain in the hip or the lower back.'] } });
  X('hipabd', 'bw', 'Side-Lying Clam', 'clam', { aka: ['Side-lying clam', 'Clam', 'Clamshell'], t: 1, r: '12-20',
    ov: { own: 1, idea: 'A clam opens your top knee like a clamshell while your feet stay together. It targets the small muscles on the outside of the hip.',
      steps: ['Lie on your side with your hips and knees bent and your feet together. Rest your head on your arm.', 'Keep your feet together and lift your top knee as high as you can without rolling your pelvis back.', 'Pause for a second and lower slowly.', 'Do all the reps and then switch sides.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Do slow reps per side. Add a band above your knees to make it harder.',
      i: { set: ['Lying on your side, hips bent to about 45 degrees, knees bent to 90, feet together.'], steps: ['Lift the top knee while the feet stay together.', 'Stop before the pelvis rolls back, and lower slowly.'], cues: ['Feet together', 'Pelvis still', 'Slow'] }, a: { pos: 'A stacked pelvis, with the top hip over the lower one.', path: 'Hip external rotation and slight abduction with a stable pelvis.' },
      mist: [['Rolling the pelvis back', 'The lower back and the hip flexors take over.', 'Keep your hips stacked and use a smaller range.']], stop: ['Pain in the hip.'] } });
  X('hipabd', 'bw', 'Side-Lying Hip Abduction', 'sidelying', { aka: ['Side-lying hip abduction', 'Extra-range side-lying hip abduction', 'Transverse extra-range side-lying hip abduction', 'Side Leg Raise', 'Side-Lying Leg Raise'], t: 1, r: '12-20',
    ov: { own: 1, idea: 'A side-lying hip abduction lifts your top leg out to the side while you lie on your side. It trains the muscles on the outside of the hip that keep the pelvis level when you walk.',
      steps: ['Lie on your side with your legs straight and stacked and your head resting on your lower arm.', 'Keep your top leg straight and your toes pointing forward (or slightly down).', 'Lift the top leg up and slightly back, leading with the heel, without rolling your hips backward.', 'Pause for a second at the top and lower slowly.', 'Do all the reps and switch sides.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Do slow reps per side. Add ankle weights or a band when it is easy.',
      i: { set: ['Body in a straight line, hips stacked, the top leg straight with toes forward.'], steps: ['Lift the leg slightly behind the line of the body.', 'Keep the pelvis stacked.', 'Lower slowly.'], cues: ['Heel leads', 'Hips stacked', 'Slow'] }, a: { pos: 'A straight line from the ear to the ankle with the pelvis stacked.', path: 'Abduction with a slight extension of the hip; an extended range works the outer glutes more.' },
      mist: [['Rolling the hips back', 'The tensor of the hip takes over and the glutes do less.', 'Keep the hips stacked and the toes forward.'], ['Lifting with the toes pointing up', 'The hip flexors take over.', 'Point the toes forward or slightly down.']], stop: ['Pain in the hip.'] } });
  X('hipabd', 'bw', 'Side-Lying Hip Raise', 'sideraise', { aka: ['Side-lying hip raise', 'Extra-range side-lying hip raise'], t: 1, r: '8-15', tip: 'Lie on your side supported on your forearm and the side of your bottom foot, lift your hips into a side bridge and lower them again. Keep your body in a straight line.' });
  X('plank', 'bw', 'Side Plank Abduction', 'side abduct', { aka: ['Side plank abduction'], t: 1, r: '8-12', m: 'GL:glute med and min', s: 'AB:obliques,~shoulders', tip: 'Take a side plank position, then lift your top leg up and slightly back, hold, and lower it, keeping your hips lifted the whole time.' });
  X('bridge', 'bw', 'Standing Glute Squeeze', 'squeeze', { aka: ['Standing glute squeeze'], t: 1, r: '20-40s', k: 'H1',
    ov: { own: 1, idea: 'A standing glute squeeze is the simplest way to switch your glutes on. You stand tall and squeeze your butt as hard as you can. It teaches you the feeling of using your glutes.',
      steps: ['Stand upright with your feet hip-width apart and your toes pointing forward.', 'Squeeze your glutes as hard as you can. Your hips will rotate outward a little and your toes may turn out.', 'Tuck your pelvis slightly to increase the feeling.', 'Hold the squeeze for the time on your plan and breathe normally.'],
      breathe: 'Breathe normally throughout.', load: 'Hold for a short time. Use it as a warm-up before squats, hinges and thrusts.',
      i: { set: ['Standing tall, toes forward, hands on your glutes if you want to feel the muscle.'], steps: ['Squeeze the glutes as hard as you can and let the hips rotate out.', 'Hold and keep breathing.'], cues: ['Squeeze hard', 'Tuck the pelvis', 'Breathe'] }, a: { pos: 'Standing with a slight posterior pelvic tilt to increase the contraction.', path: 'An isometric contraction with no movement.' },
      mist: [['Leaning back and arching the lower back', 'The lower back takes over from the glutes.', 'Stand tall and tuck your pelvis slightly.']], stop: [] } });
  X('glutekick', 'bw', 'Prone Figure-4 Glute Raise', 'fig4', { aka: ['Prone figure-4 glute raise', 'Extra-range prone figure-4 glute raise'], t: 1, r: '10-15',
    ov: { own: 1, idea: 'A prone figure-4 glute raise has you lie face down with your legs crossed in the shape of a 4, and lift your knee off the floor by rotating your hip. It works the glutes without much strain on the lower back.',
      steps: ['Lie face down with your forehead on your stacked hands and your legs straight.', 'Bend one knee and rest that ankle on the opposite thigh just above the knee, so that your legs form a figure 4.', 'Keep that ankle where it is and turn the hip of the bent leg to lift its knee off the floor.', 'Hold briefly, then lower slowly.', 'Do all the reps on one side and switch.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Do slow reps per side.',
      i: { set: ['Lying face down, the legs in a figure 4, forehead on your hands.'], steps: ['Rotate the hip to lift the knee off the floor.', 'Keep the torso still, with the hips on the floor.'], cues: ['Rotate, do not roll', 'Hips down', 'Slow'] }, a: { pos: 'A prone position with the pelvis flat on the floor.', path: 'Hip rotation and slight extension lift the knee; do not twist the torso or lift the hips.' },
      mist: [['Twisting the torso to lift the knee', 'The lower back takes the load.', 'Keep your hips and ribs flat on the floor.']], stop: ['Pain in the lower back or hip.'] } });

  // ---- adductors
  X('adduct', 'bw', 'Copenhagen Hip Adduction', 'copenhagen', { aka: ['Copenhagen hip adduction', 'Short-lever Copenhagen hip adduction', 'Copenhagen Plank'], g: 'bench', t: 2, r: '6-12', k: 'H3 L1',
    ov: { own: 1, idea: 'A Copenhagen hip adduction is a side plank with your top leg resting on a bench. You lift your hips and your bottom leg toward the bench, which works the inner thigh very hard. It is great for groin strength.',
      feel: 'You should feel your inner thigh of the top leg working hard. Start with a short lever (the top knee on the bench).',
      steps: ['Lie on your side with your top leg on a bench: for an easier "short lever" version, put your top knee on the bench; for a harder version, put your top ankle on it.', 'Hold yourself up on your forearm with your elbow under your shoulder.', 'Lift your hips and your bottom leg so that your body makes a straight line, and hold or lift the bottom leg toward the bench.', 'Lower under control and repeat. Switch sides.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with a few reps or short holds with the short lever. Make the lever longer over weeks.',
      i: { set: ['Forearm under the shoulder, the top knee (short lever) or ankle (long lever) on the bench.'], steps: ['Lift the hips so that the body is straight.', 'Raise and lower the bottom leg toward the bench, or hold.', 'Keep the hips stacked.'], cues: ['Hips high', 'Straight line', 'Short lever first'] },
      a: { pos: 'A side plank position with the top adductors loaded against the bench.', path: 'The pelvis lifts using the top-leg adductors; the lower leg moves up toward the bench.', prog: 'Lengthen the lever slowly; add reps or hold time.' },
      mist: [['Going to the long lever too soon', 'A groin strain is easy to get.', 'Start with the short lever and progress slowly.'], ['Letting the hips sag', 'The inner thigh does less.', 'Keep the hips lifted and in line.']], stop: ['Pain in the groin or inner thigh.'] } });
  X('adduct', 'bw', 'Side-Lying Hip Adduction', 'sidelying', { aka: ['Side-lying hip adduction'], t: 1, r: '12-20',
    ov: { own: 1, idea: 'A side-lying hip adduction lifts your bottom leg toward the ceiling while you lie on your side. It trains the inner thigh.',
      steps: ['Lie on your side. Keep the lower leg straight and bend the upper knee, planting that foot on the floor ahead of the lower knee.', 'Keep your bottom leg straight and your toes pointing forward.', 'Lift the bottom leg up as high as you can without rolling your hips.', 'Hold briefly and lower slowly.', 'Do all the reps and then switch sides.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Do slow reps per side.',
      i: { set: ['Bottom leg straight, top foot in front on the floor, hips stacked.'], steps: ['Lift the bottom leg with the toes forward.', 'Lower slowly.'], cues: ['Stack the hips', 'Toes forward', 'Slow'] }, a: { pos: 'A stacked pelvis with the top leg out of the way.', path: 'Adduction of the bottom hip through a short range.' },
      mist: [['Rolling the hips', 'The movement leaves the inner thigh.', 'Keep your hips stacked.']], stop: ['Pain in the groin.'] } });
  X('adduct', 'mch', 'Hip Adduction Machine', '', { aka: ['Machine Hip Adductor', 'Hip Adductor Machine', 'Adductor Machine', 'Hip Adduction Machine'], mc: 'hipabd', t: 1, r: '12-15' });

  // ---- hamstrings
  X('nordic', 'bw', 'Nordic Ham Curl', '', { aka: ['Nordic ham curl', 'Nordic Hamstring Curl', 'Nordic Curl', 'Nordic Hamstring Curl (Negative)'], t: 2, r: '3-6' });
  X('nordic', 'partner', 'Partner-Assisted Nordic Ham Curl', 'partner', { aka: ['Partner-assisted Nordic ham curl'], t: 2, r: '3-6', pos: 'Kneel on a soft mat with your partner holding your ankles down firmly with both hands.' });
  X('nordic', 'partner', 'Partner-Assisted Flexed Nordic Ham Curl', 'partner flexed', { aka: ['Partner-assisted flexed Nordic ham curl'], t: 2, r: '3-6', tip: 'A little bend at the hips makes the lever shorter and the exercise easier.' });
  X('legext', 'bw', 'Reverse Nordic Curl', 'reversenordic', { aka: ['Reverse Nordic curl', 'Reverse nordic curl'], t: 2, r: '4-8', k: 'K3 A1',
    ov: { own: 1, idea: 'A reverse Nordic curl has you kneel and lean backward slowly, keeping your body in a straight line from the knees to the head. It works the thighs at a long length and also stretches the front of the hips.',
      feel: 'You should feel a strong stretch and burn in the fronts of your thighs. Go slowly and stop if your knees complain.',
      steps: ['Kneel on a soft mat with your body upright, a straight line from your knees to your head. Cross your arms over your chest or hold on to something in front of you.', 'Squeeze your glutes and lean back slowly from the knees, keeping your body straight.', 'Go back only as far as you can while you can still pull yourself up.', 'Pull yourself back to upright using your thighs.', 'Repeat for the reps on your plan.'],
      breathe: 'Breathe in as you lean back and breathe out as you come up.', load: 'Start with a very small range and just a few reps. Hold on to a support in front of you and add range as you get stronger.',
      i: { set: ['Kneeling on a pad, body upright, the glutes squeezed.'], steps: ['Lean back as a single straight line from the knees.', 'Pull back to upright with the thighs.'], cues: ['One straight line', 'Slow', 'Small range at first'] }, a: { pos: 'A straight line from knee to head, with a posterior pelvic tilt to protect the lower back.', path: 'Knee extension torque is greatest at long muscle length as you lean back.' },
      mist: [['Bending at the hips', 'It shortens the lever and takes the load off the thighs.', 'Keep your body in a straight line.'], ['Leaning back too far', 'You cannot pull yourself up and the knees take strain.', 'Use a smaller range or hold a support.']], stop: ['Pain at the front of the knee.'] } });
  X('slidecurl', 'bw', 'Single-Leg Sliding Leg Curl', 'one', { aka: ['Single-leg sliding leg curl', 'Single-leg gliding leg curl', 'Eccentric single-leg sliding leg curl'], t: 2, r: '4-8', tip: 'Do the slow slide out on one leg and come back with two legs if the one-leg pull-in is too hard.' });
  X('slidecurl', 'slider', 'Gliding Leg Curl', '', { aka: ['Gliding leg curl', 'Paper plate sliding leg curl', 'Sliding leg curl (sliders)'], t: 1, r: '8-12' });
  X('slidecurl', 'bw', 'Shoulder-and-Foot-Elevated Hamstring Curl', 'feetup', { aka: ['Shoulder and foot elevated knee flexion pulse', 'Single-leg shoulder and foot elevated knee flexion', 'Single-Leg Shoulder and Foot Elevated Knee Flexion Pulse'], g: 'bench,box', t: 2, r: '6-12',
    ov: { own: 1, idea: 'This is a hamstring curl done lying on your back with your shoulders on a bench and your heels on a higher surface. You dig your heels in and pull your body up by bending your knees. The range is small, but it is a good way to work the hamstrings with only your body weight.',
      steps: ['Lie with your upper back across a bench or couch and your hips low, close to the floor. Rest both heels on a sturdy surface such as a table, ideally higher than your shoulders, and fold your arms over your chest or hold them out to the sides.', 'Press your heels down into the surface and curl your hips upward by bending your knees.', 'Keep going until your knees are as high as you can bring them, powered by the hamstrings.', 'Lower slowly back to the start and repeat.'],
      breathe: 'Breathe out as you pull up and breathe in as you lower.', load: 'Do small, controlled reps with the double-leg version. Move to one leg only when you can control the lowering.',
      i: { set: ['Shoulders on a bench, butt on the floor, heels on a higher stable surface.'], steps: ['Dig the heels in and pull the hips up with the hamstrings.', 'Lower slowly.'], cues: ['Dig the heels', 'Knees high', 'Slow lowering'] }, a: { pos: 'The body forms a bridge between two surfaces with the hamstrings loaded at the heels.', path: 'A short range from a lowered hip position to full hip lift by knee flexion.' },
      mist: [['Using a surface that is not stable', 'It can slide and drop you.', 'Use a solid table or box.']], stop: ['A sudden hamstring pull or cramp that does not ease.'] } });
  X('legext', 'mch', 'Short-Arc Leg Extension', 'short', { aka: ['Machine Leg Extension With Short Arc', 'Short-Arc Leg Extension'], mc: 'legext', t: 1, r: '12-20', tip: 'Work only through the last half of the range, from about 45 degrees to straight, with a firm squeeze at the top.' });
  X('legext', 'mch', 'Single-Leg Extension', 'one', { aka: ['One-Leg Extension', 'One-leg extension'], mc: 'legext', t: 1, r: '10-15' });
  X('legext', 'bw', 'Prone Single-Leg Extension', 'prone', { aka: ['Prone single-leg leg extension'], g: 'box', t: 2, r: '6-12',
    ov: { own: 1, idea: 'This is a push-up position with one foot resting on a chair. You bend and straighten the knee of that leg, so the thigh works at a short length while your upper body and core hold you in place.',
      steps: ['Set yourself up as if at the top of a push-up, hands under your shoulders, with the top of one foot (the instep) resting on a chair, table or couch.', 'Cross the other ankle behind the leg that is on the chair.', 'Bend the knee of the leg on the chair and let your hips sink until the knee almost touches the floor.', 'Lift by straightening that knee and pushing your hips high, squeezing the thigh.', 'Hold briefly and return. Do all the reps and then switch sides.'],
      breathe: 'Breathe in as you lower and breathe out as you lift.', load: 'Do slow reps per side; rise onto the toes of the other leg at the top if that is more comfortable.',
      i: { set: ['Hands on the floor under the shoulders, the instep of one foot on a stable support.'], steps: ['Sink the hips by bending the knee of the supported leg.', 'Straighten the knee and push the hips high.'], cues: ['Squeeze the thigh', 'Hips high', 'Slow lowering'] }, a: { pos: 'A push-up position with one foot elevated.', path: 'Knee extension at short muscle length: the hips rise as the knee straightens.' },
      mist: [['Letting the lower back sag', 'The spine takes strain.', 'Brace your trunk and glutes.']], stop: ['Pain in the knee or the wrist.'] } });

  // ---- calves and ankles
  X('calf', 'mch', 'Donkey Calf Raise', 'donkey', { aka: ['Machine Donkey Calf Raise', 'Donkey calf raise'], mc: 'calf', t: 1, r: '10-20',
    tip: 'Bend at the hips so your torso is parallel to the floor (resting on a pad or bench) with weight across your hips, and do the raise with straight knees.' });
  X('calf', 'mch', 'Calf Sled Machine', 'legpress', { aka: ['Calf-Sled Machine', 'Calf sled'], mc: 'calf', t: 1, r: '10-20' });
  X('calf', 'db', 'Dumbbell Single-Leg Calf Raise', 'standing one', { aka: ['Dumbbell One-Leg Calf Raise', 'Single-Leg Heel Raise With Dumbbells', 'Single-Leg Dumbbell Calf Raise'], t: 1, r: '10-20', tip: 'Hold a dumbbell in the hand on the same side as the working leg (or the other side for balance) and hold a wall with the other hand.' });
  X('calf', 'bw', 'Elevated Calf Raise', 'standing elevated', { aka: ['Elevated calf raise'], g: 'box', t: 1, r: '12-25', tip: 'Stand with the balls of your feet on the edge of a step so your heels can drop below the step for a deeper stretch.' });
  X('calf', 'bw', 'Single-Leg Elevated Calf Raise', 'standing one elevated', { aka: ['Single-leg elevated calf raise'], g: 'box', t: 1, r: '8-15' });
  X('calf', 'bw', 'Squat Calf Raise', 'squat', { aka: ['Squat calf raise'], t: 1, r: '12-20', tip: 'Hold a deep squat and rise and lower your heels as in a calf raise. The bent knees shift more work to the muscle under the main calf.' });
  X('calf', 'bb', 'Barbell Seated Calf Raise', 'seated', { aka: ['Barbell seated calf raise'], t: 1, r: '10-20', tip: 'Sit on a bench with a barbell (padded) across your thighs, just above your knees, and the balls of your feet on a block.' });
  X('ankle', 'ankle', 'Dorsiflexion With Ankle Weights', '', { aka: ['Dorsiflexion With Ankle Weights', 'Tibialis Raise With Ankle Weights'], t: 1, r: '15-25', pos: 'Sit with your legs straight out and ankle weights strapped over your feet, and lift your toes toward your shins.' });
  X('ankle', 'band', 'Dorsiflexion With Band', '', { aka: ['Dorsiflexion With Band', 'Band Dorsiflexion'], t: 1, r: '15-25', pos: 'Sit with a band looped around the top of your foot and anchored in front of you; pull your toes toward your shin against the band.' });
  X('ankle', 'band', 'Foot Eversion With Band', 'eversion', { aka: ['Foot Eversion With Band', 'Band Ankle Eversion'], t: 1, r: '15-25', pos: 'Sit with a band around the forefoot and anchored on the inside; turn the sole of your foot outward against the band.' });
  X('calf', 'band', 'Plantar Flexion With Band', 'seated', { aka: ['Plantar Flexion With Band', 'Band Plantar Flexion'], t: 1, r: '15-25', pos: 'Sit with your leg straight and a band around the ball of your foot, holding the ends; push your foot away from you like pressing a pedal.' });
  X('ankle', 'bosu', 'Foot Inversion on BOSU', 'inversion', { aka: ['Foot Inversion on BOSU', 'Foot inversion'], t: 1, r: '10-15', pos: 'Stand on a balance trainer on one foot and gently roll the foot so the sole faces inward, controlling the movement slowly.' });
})(typeof window !== 'undefined' ? window : globalThis);
