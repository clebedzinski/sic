/* ============================================================================================
   SIC exercise guides - CORE families (v0.8.0): crunches, sit-ups, leg raises, rollouts, twists, side bends, anti-rotation, crawls and dead bugs, V-ups, carries, kettlebell halo, neck.
   Own-words instruction.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('crunch', {
    label: 'Crunch', kind: 'Isolation: the trunk curls', motion: 'crunch',
    idea: 'A crunch curls your ribs toward your hips by shortening your stomach muscles. Only your upper body curls; the rest of you stays still. It trains the abs (the "six-pack" muscles).',
    feel: 'You should feel your stomach muscles tighten between your ribs and your hips. If your neck hurts or your hip muscles work most, shorten the movement and slow down.',
    steps: [
      'Set up for your version: lying on your back with your knees bent, or kneeling at a cable, or sitting at the machine. Rest your hands lightly by your head or on your chest (not pulling on your neck).',
      'Press your lower back lightly into the floor (or the pad) and take a breath.',
      'Curl your upper body forward by pulling your ribs toward your hips. Your lower back stays down and your chin stays off your chest, as if holding a small ball under it.',
      'Squeeze your stomach muscles for a second at the top. The range is short; you only need to lift your shoulder blades.',
      'Lower slowly and repeat.'
    ],
    breathe: 'Breathe out as you curl up and breathe in as you lower.',
    load: 'Start with slow reps without weight. When that is easy, add weight (a cable or machine stack) rather than going for hundreds of reps.',
    i: {
      set: ['Lower back pressed lightly into the pad or floor, hands off the neck, a neutral head with the chin slightly tucked.'],
      steps: [
        'Start by drawing the ribs toward the hips, curling the spine up one segment at a time.',
        'Squeeze the abs hard at the top; do not pull with the arms or with the neck.',
        'Return slowly under control without resting between reps.'
      ],
      cues: ['Ribs to the hips', 'Chin slightly tucked', 'Hands off the neck', 'Squeeze the abs', 'Slow lowering']
    },
    a: {
      pos: 'The spine is the lever: the movement is flexion of the lumbar and lower thoracic spine, and not a hip hinge. A posterior pelvic tilt at the start sets the abs. On a cable or machine, the load is held by the abs, so keep the arms passive.',
      path: 'The ribcage moves toward the pelvis through a short range (about 30 to 40 degrees of spinal flexion). Beyond that the hip flexors take over and add little to the abs. On a cable, think about rounding the spine, not about sitting back on the heels.',
      brace: 'Exhale fully at the top to bring the ribs down and tighten the abs hard; inhale on the way back and do not let go of the tension.',
      tempo: 'A 1 to 2 second curl, a 1 to 2 second squeeze and a 2 to 3 second return. Loaded sets work with moderate reps; bodyweight sets can go higher.',
      notes: ['The abs respond well to load just like other muscles: progress with weight on a cable or machine instead of endless bodyweight reps.', 'Pulling on the neck is the most common error, so keep your hands light.'],
      prog: 'Add small amounts of load, slow the tempo or hold a pause at the top.'
    },
    mist: [
      ['Pulling on the neck with your hands', 'It strains the neck and takes the work off your abs.', 'Keep your hands light by your ears or crossed on your chest.'],
      ['Sitting all the way up', 'The hip muscles take over from the abs.', 'Curl only until your shoulder blades are off the floor.'],
      ['Swinging with momentum', 'Momentum lets the abs rest.', 'Move slowly and pause at the top.'],
      ['Holding your breath', 'It raises pressure in your head and tires you.', 'Breathe out as you curl.']
    ],
    stop: ['Neck pain, or pain in the lower back.', 'A bulge along the middle of your stomach when you curl up: stop and get it checked.'],
    by: {
      cable: {
        get: ['Clip a rope to the high pulley. Kneel facing the machine, take the ends of the rope and hold them beside your ears (or on your forehead), with your hips over your knees.'],
        put: ['Let the rope go back to the start slowly, then let the weight rest on the stack before you let go.'],
        steps: [
          'Kneel a short distance from the machine with your hips over your knees and hold the rope beside your ears. Keep your hips still throughout.',
          'Take a breath and tighten your stomach.',
          'Curl your upper body down by pulling your ribs toward your hips and rounding your back, until your elbows are close to your thighs. Do not sit back on your heels.',
          'Squeeze your stomach for a second at the bottom.',
          'Come back up slowly, one segment of your spine at a time, until you are tall again.'
        ],
        isteps: [
          'Hips over knees and still. The rope stays beside your ears; the arms do not pull.',
          'Round the spine, bringing the ribs toward the hips; the hips do not travel back.',
          'Squeeze at the bottom and exhale fully.',
          'Return slowly and keep tension on the abs at the top.'
        ]
      },
      mch: {
        get: ['Adjust the seat so that the pivot of the machine is level with your waist and the pad or handles are right where your arms or chest land. Set a light weight.'],
        put: ['Let the machine return slowly before you let go.']
      },
      bw: {
        get: ['Lie face-up on a mat with your knees bent and both feet planted on the floor.']
      }
    }
  });

  G.family('situp', {
    label: 'Sit-up', kind: 'Compound: the trunk lifts', motion: 'situp',
    idea: 'A sit-up lifts your whole upper body from the floor to sitting. Your stomach and hip muscles work together to do it.',
    feel: 'You should feel your stomach muscles and the fronts of your hips. If your lower back or neck hurts, do crunches instead.',
    steps: [
      'Lie face-up with your knees bent and both feet planted on the floor (hold them down or tuck them under something if needed). Cross your arms over your chest.',
      'Tighten your stomach and tuck your chin slightly.',
      'Curl your upper body up, rounding your spine, until you are sitting up.',
      'Pause for a second at the top.',
      'Lower slowly, one part of your spine at a time, until your back touches the floor.'
    ],
    breathe: 'Breathe out as you sit up and breathe in as you lower.',
    load: 'Start with slow reps. Hold a weight at your chest only when body weight feels easy.',
    i: {
      set: ['Knees bent, feet flat, arms crossed over the chest.'],
      steps: ['Curl up, rounding the spine, until you are sitting.', 'Lower slowly and keep the tension on the abs.'],
      cues: ['Roll up', 'Slow lowering', 'Chin slightly tucked']
    },
    a: {
      pos: 'Anchoring the feet lets the hip flexors do more of the work; a free-feet sit-up is harder on the abs. Keep the spine rounding through the movement.',
      path: 'The spine flexes and the hips flex; the second half of the movement is mostly hip flexion.',
      brace: 'Brace the stomach all the way and exhale as you rise.',
      tempo: 'A 2 second rise and a 3 second descent.',
      notes: ['Many people do better with crunches or leg raises for the abs; sit-ups can bother the lower back.'],
      prog: 'Slow the tempo, hold a weight at the chest or use a decline bench.'
    },
    mist: [
      ['Yanking on the neck', 'It strains the neck.', 'Cross your arms on your chest.'],
      ['Throwing yourself up with momentum', 'The abs do less work.', 'Rise slowly and lower slowly.'],
      ['Arching the lower back at the bottom', 'It strains the lower back.', 'Keep your lower back lightly pressed into the floor.']
    ],
    stop: ['Pain in the lower back or the neck.'],
    by: {}
  });

  G.family('legraise', {
    label: 'Leg raise and reverse crunch', kind: 'Compound: the legs lift, the pelvis curls', motion: 'legraise',
    idea: 'A leg raise lifts your legs (or knees) up while you hang from a bar or lie down. Curling your pelvis up at the end trains the lower abs and the hip flexors.',
    feel: 'You should feel your lower stomach and the fronts of your hips. If your lower back arches or aches, bend your knees or do a smaller range.',
    steps: [
      'Set up for your version: hanging from a bar with straight arms, resting on your forearms in a captain\'s chair, or lying flat on your back with your arms by your sides.',
      'Tighten your stomach and squeeze your glutes. Do not swing.',
      'Lift your knees (or your legs) up toward your chest, curling your hips up at the end so your lower back rounds slightly.',
      'Pause for a second at the top.',
      'Lower your legs slowly. Do not let them swing back down.'
    ],
    breathe: 'Breathe out as you lift and breathe in as you lower.',
    load: 'Start with bent knees and slow reps. When that is easy, straighten the legs. Add ankle weights or hold a weight between your feet only when your form is perfect.',
    i: {
      set: ['Shoulders pulled down away from your ears (if hanging), a tight stomach and a still body.', 'Legs together; knees bent for the easier version.'],
      steps: [
        'Lift the legs by tilting the pelvis up, not just bending at the hips.',
        'Pause at the top without swinging.',
        'Lower slowly and keep the tension; stop the set when you start to swing.'
      ],
      cues: ['Curl the pelvis up', 'No swinging', 'Shoulders down', 'Slow lowering']
    },
    a: {
      pos: 'Hang with the shoulders actively pulled down (not hanging loose) and the ribs down. The abs work when the pelvis tilts up (a posterior pelvic tilt); if only the hips flex, the hip flexors do the work. A captain\'s chair supports the back and removes the grip demand.',
      path: 'The legs rise as the pelvis tilts up and the lower back rounds slightly. Finishing at about hip height trains the hip flexors; finishing higher with a curl trains the abs. Lower with control to a slightly hollow hang.',
      brace: 'Exhale fully to bring the ribs down and keep the trunk braced. No kipping.',
      tempo: 'A 1 to 2 second lift, a 1 second pause and a 2 to 3 second lowering.',
      notes: ['Bending your knees makes the lever shorter and easier; the straight-leg version is much harder.', 'If your grip fails first, use straps or a captain\'s chair.'],
      prog: 'Progress from knee raises to bent-leg raises, then straight-leg raises, then toes-to-bar or weighted.'
    },
    mist: [
      ['Swinging the body', 'The abs do less work and your shoulders take a beating.', 'Stop the swing before each rep and lift slowly.'],
      ['Lifting only with the hip flexors', 'The abs do little.', 'Tilt your pelvis up so your lower back rounds at the top.'],
      ['Arching the lower back at the bottom', 'It strains the lower back.', 'Keep the ribs down and stop the set when you cannot.'],
      ['Letting the shoulders hang loose', 'The shoulders take the load on their joints.', 'Pull your shoulders down before each rep.']
    ],
    stop: ['Pain in the lower back, the shoulder or the front of the hip.', 'Losing your grip: drop down safely and rest.'],
    by: {
      bw: {
        get: ['Hang from a bar with an overhand grip a little wider than your shoulders (or rest your forearms on the pads of a captain\'s chair with your back against the pad). For the floor version, lie on your back with your hands under your hips.']
      }
    }
  });

  G.family('rollout', {
    label: 'Rollout', kind: 'Compound: the trunk resists extension', motion: 'rollout',
    idea: 'A rollout has you roll a wheel (or a barbell) forward from your knees while keeping your body straight, then pull it back. It makes your stomach work very hard to stop your lower back from sagging.',
    feel: 'You should feel your abs and sides working hard. If your lower back aches, you are going too far or letting your hips sag.',
    steps: [
      'Kneel on a mat with the wheel (or a loaded bar) in front of you and your hands on the handles, a shoulder-width apart.',
      'Round your back slightly, pull your ribs down and tuck your hips under. Squeeze your glutes.',
      'Roll forward slowly, keeping your back rounded and your hips tucked, until your body is stretched out as far as you can go without your lower back arching.',
      'Stop before your hips sag or your back arches.',
      'Pull the wheel back toward your knees by squeezing your stomach and bringing your ribs toward your hips.'
    ],
    breathe: 'Breathe in as you roll out and breathe out as you pull back in.',
    load: 'Start with a short range (roll out only a little) and just a few reps. Add range slowly, and keep your hips tucked.',
    i: {
      set: ['Hands shoulder-width apart, ribs down, hips tucked, glutes squeezed.'],
      steps: ['Roll out slowly while keeping the ribs pulled toward the hips.', 'Stop at the last point where your back stays rounded.', 'Pull back with the abs, not with the arms or the hips.'],
      cues: ['Hips tucked', 'Ribs down', 'Slow roll', 'Stop before the arch']
    },
    a: {
      pos: 'Hold a hollow body: a slight posterior pelvic tilt and the ribs pulled toward the hips. A shorter lever (starting from the knees, a smaller range) is easier.',
      path: 'The arms move overhead as the body extends; the shoulders open and the lats help to pull back. The range ends at the point where the lumbar spine begins to extend.',
      brace: 'Maximum trunk bracing; inhale as you go out and exhale as you pull back.',
      tempo: 'A 3 second roll out, a short pause, a 2 second pull back. Low to moderate reps work well.',
      notes: ['A wall behind the wheel makes a safe stopping point.', 'A standing rollout is an advanced progression; most people should master the kneeling rollout first.'],
      prog: 'Lengthen the range a little at a time, slow the tempo, or add a pause at the end range.'
    },
    mist: [
      ['Letting the hips sag', 'The lower back arches and takes the load.', 'Tuck your hips and roll out less far.'],
      ['Piking the hips up', 'It makes the exercise easier and loses the abs.', 'Keep your body in a straight line.'],
      ['Rolling out too far too soon', 'The spine takes a sharp stretch.', 'Go only as far as you can pull back with a rounded back.']
    ],
    stop: ['Pain in the lower back or the front of the shoulder.'],
    by: {
      bb: {
        get: ['Load the bar with small round plates (and collars) so that it can roll on the floor, kneel on a mat and take the bar with a shoulder-width grip.'],
        put: ['Roll the bar back to your knees, set it down and stand up.']
      }
    }
  });

  G.family('twist', {
    label: 'Twist and chop', kind: 'Isolation: the trunk rotates', motion: 'twist',
    idea: 'A twist or chop turns your ribs from one side to the other, using the muscles on the sides of your waist (the obliques). The turn comes from the trunk, not from swinging your arms.',
    feel: 'You should feel the sides of your waist working. If your lower back twists, make the movement smaller and control it.',
    steps: [
      'Set up for your version: sitting with your knees bent and leaning back slightly (a Russian twist), or standing sideways at a cable machine (a chop).',
      'Tighten your stomach and hold your hands, or the weight if you use one, in front of your chest with your arms mostly straight.',
      'Turn your ribs and shoulders to one side, so that your hands move across your body, keeping your hips and legs still (a chop: pivot your back foot).',
      'Pause for a second and turn back through the middle to the other side.',
      'Keep a steady rhythm and count each side as a rep.'
    ],
    breathe: 'Breathe out as you turn and breathe in as you come back.',
    load: 'Start with no weight or a very light one. A good weight lets you do smooth turns on each side with a still pelvis.',
    i: {
      set: ['A tall spine, ribs over the hips, abs braced; the hands in front of the chest.'],
      steps: ['Rotate from the ribs, with the shoulders and hands following the ribcage.', 'Keep the hips and legs still (or pivot the back foot on a chop).', 'Control the turn back; do not let the weight yank you.'],
      cues: ['Turn from the ribs', 'Hips still', 'Tall spine', 'Control the return']
    },
    a: {
      pos: 'Keep a neutral spine; the rotation is mostly thoracic, and the lumbar spine has little rotation to give. In a seated twist, lean back until the abs are working and keep the feet down or up depending on the difficulty.',
      path: 'A diagonal cable chop travels from high to low or low to high across the body; the arms stay in front of the chest and the ribcage drives the movement while the hips stay square or pivot with the back foot.',
      brace: 'Brace the trunk, keep the ribs stacked over the pelvis and exhale as you turn.',
      tempo: 'A smooth, controlled turn with a 1 second pause at each side. Moderate reps work well on each side.',
      notes: ['The trunk is built to resist rotation as much as produce it; pair twists with anti-rotation work (Pallof press).', 'Moving fast with a heavy weight turns the twist into a swing and loads the lower back.'],
      prog: 'Add reps, then weight in small steps, then slow the tempo.'
    },
    mist: [
      ['Swinging the arms instead of turning the ribs', 'The obliques do little.', 'Keep your arms steady in front of your chest and turn your ribs.'],
      ['Rounding the lower back', 'It strains the spine.', 'Sit tall and keep the chest up.'],
      ['Going too fast', 'The weight yanks you around.', 'Slow down and keep the movement controlled.'],
      ['Moving the hips and legs', 'The twist comes from the hips, not the ribs.', 'Keep your hips still (or pivot the back foot on a chop).']
    ],
    stop: ['Pain in the lower back, or a pinching feeling in the spine.'],
    by: {
      cable: {
        get: ['Set the pulley at the height the chop needs and clip on a handle. Stand sideways to the machine with your feet a little wider than your hips and take the handle with both hands.'],
        put: ['Let the handle return slowly and put the weight on the stack gently.']
      },
      db: {
        get: ['Sit on the floor with your knees bent and your heels on the floor, and hold one dumbbell at your chest with both hands. Lean back until your abs are working.']
      }
    }
  });

  G.family('sidebend', {
    label: 'Side bend', kind: 'Isolation: the trunk bends sideways', motion: 'sidebend',
    idea: 'A side bend tilts your upper body sideways at the waist against a weight held in one hand. It trains the muscles on the sides of your waist.',
    feel: 'You should feel the side of your waist working. Keep the weight modest.',
    steps: [
      'Stand tall with your feet hip-width apart and hold a weight in one hand at your side (or nothing at all for an easier version). Put the other hand lightly on your hip or behind your head.',
      'Tighten your stomach and keep your hips and chest facing forward.',
      'Slowly lean to the side with the weight, sliding it down your leg, until you feel a stretch on the other side.',
      'Squeeze the side of your waist to lift your body back to standing, and tilt a little to the other side if you want.',
      'Do all the reps on one side, then switch.'
    ],
    breathe: 'Breathe in as you lean and breathe out as you come back up.',
    load: 'Start with a light weight and steady reps on each side. Heavy side bends thicken the waist and rarely help.',
    i: {
      set: ['Tall posture, one weight at your side, the chest facing forward.'],
      steps: ['Tilt sideways in a straight line, not forward or back.', 'Return using the side of your waist.'],
      cues: ['Straight sideways', 'No twisting', 'Control both ways']
    },
    a: {
      pos: 'Keep the pelvis level and the head in line with the spine; the movement is pure frontal-plane flexion of the spine.',
      path: 'Lean until the weight is about at knee level and the opposite obliques are stretched, then return to just past neutral.',
      brace: 'Brace lightly; let the sides of the waist do the work.',
      tempo: 'A 2 to 3 second lean, a 1 to 2 second return.',
      notes: ['Use a light to moderate weight; heavy side bends add a lot of load to the spine for little gain.'],
      prog: 'Increase reps first, then load.'
    },
    mist: [
      ['Leaning forward or back as you bend', 'The movement leaves the sideways plane.', 'Imagine standing between two walls.'],
      ['Using a heavy weight', 'The spine takes strain.', 'Use a lighter weight.']
    ],
    stop: ['Pain in the lower back or the spine.'],
    by: {}
  });

  G.family('antirot', {
    label: 'Anti-rotation press', kind: 'Isometric: the trunk resists a twist', motion: 'antirot', unit: 'press',
    idea: 'A Pallof press has a cable or band pulling your trunk sideways while you press your hands out and hold still. Your waist and stomach muscles work to stop you from twisting. It builds a strong, steady trunk.',
    feel: 'You should feel your stomach and the sides of your waist working to hold you still. If your shoulders or back take over, use a lighter band or step closer to the anchor.',
    steps: [
      'Anchor a band (or a cable at chest height) next to you. Stand sideways to it with your feet shoulder-width apart and your knees slightly bent. Hold the handle in both hands at your chest.',
      'Step far enough away that the band is pulling you toward the anchor. Keep your hips and shoulders facing forward.',
      'Press the handle straight out in front of your chest until your arms are straight.',
      'Hold for a moment and resist the pull. Do not let your body twist or lean toward the anchor.',
      'Bring the handle back to your chest slowly and repeat, then switch sides.'
    ],
    breathe: 'Breathe steadily and do not hold your breath while you hold the press.',
    load: 'Start with a light band and steady reps on each side. Make it harder by standing farther from the anchor or using a stronger band.',
    i: {
      set: ['Feet shoulder-width, knees slightly bent, hips and shoulders square; the handle held at the chest.'],
      steps: ['Press the handle straight out without letting your body turn toward the anchor.', 'Hold and resist for 2 to 3 seconds.', 'Bring it back in slowly with your hips still.'],
      cues: ['Do not twist', 'Hips square', 'Press out and hold', 'Slow return']
    },
    a: {
      pos: 'Stance width and the distance from the anchor set the load; a staggered or half-kneeling stance adds balance demands. Keep the ribs down and the pelvis neutral.',
      path: 'The hands move on the midline from the chest to full arm extension and back. The goal is zero movement elsewhere.',
      brace: 'Bracing and steady breathing while the trunk resists rotation; avoid leaning away from the anchor to compensate.',
      tempo: 'A 2 second press out, a 2 to 5 second hold and a 2 second return.',
      notes: ['Hold longer or step farther away to make it harder.', 'You can press overhead or diagonally to vary the lever arm.'],
      prog: 'Progress from standing to half-kneeling, to a longer hold, to a heavier band or a cable stack.'
    },
    mist: [
      ['Twisting toward the anchor', 'The press stops being anti-rotation.', 'Use a lighter band or stand closer.'],
      ['Leaning away from the anchor', 'The lower back and hips cheat.', 'Stay tall and square.'],
      ['Shrugging the shoulders', 'The traps take over.', 'Keep your shoulders down.']
    ],
    stop: ['Pain in the lower back.'],
    by: {
      band: {
        get: ['Anchor the band at chest height on a solid post or a door anchor and check that it is secure. Step away from it until the band is under light tension.'],
        put: ['Let the band go back toward the anchor slowly.']
      },
      cable: {
        get: ['Set the pulley at chest height with a single handle. Stand sideways to the machine and take the handle in both hands at your chest.'],
        put: ['Let the weight stack come to rest gently.']
      }
    }
  });

  G.family('crawl', {
    label: 'Dead bug and bird dog', kind: 'Core control: limbs move, the trunk stays still', motion: 'crawl',
    idea: 'Dead bugs (on your back) and bird dogs (on hands and knees) move your arms and legs while your trunk stays perfectly still. They teach your core to hold your spine steady while your limbs move, which is useful for every lift.',
    feel: 'You should feel your stomach and the muscles along your spine working to hold you steady. If your lower back arches or your hips rock, make the movement smaller.',
    steps: [
      'Set up for your version: lying on your back with your arms up toward the ceiling and your knees bent over your hips (a dead bug), or on your hands and knees with your shoulders over your hands and your hips over your knees (a bird dog).',
      'Press your lower back gently into the floor (dead bug) or keep it flat like a table (bird dog), and tighten your stomach.',
      'Move one arm and the opposite leg slowly away from your body (lowering them toward the floor for the dead bug, or reaching them out for the bird dog) without letting your back arch or your hips rock.',
      'Pause for a second at the end.',
      'Return them slowly and switch to the other arm and leg.'
    ],
    breathe: 'Breathe out as you reach and breathe in as you return. Keep your breathing steady.',
    load: 'These are control exercises, so go slowly. Do controlled reps on each side. Add ankle weights only when your form is perfect.',
    i: {
      set: ['A neutral spine: your lower back flat to the floor (dead bug) or a flat back like a table (bird dog), ribs down.'],
      steps: ['Reach the opposite arm and leg away slowly.', 'Stop before your back arches or your hips tilt.', 'Return and switch, with the movement slow and smooth.'],
      cues: ['Back flat', 'Opposite arm and leg', 'Slow and smooth', 'Do not rock the hips']
    },
    a: {
      pos: 'A neutral spine and a stable pelvis, with the ribs pulled down. In a dead bug, a posterior pelvic tilt makes the abs work more; in a bird dog, a level pelvis stops the hip rotating open.',
      path: 'Limbs move through a range where the trunk stays fixed. Keep the reach slow and exact, and shorten the range if the pelvis moves.',
      brace: 'Exhale as you reach to bring the ribs down. Maintain light, even bracing.',
      tempo: 'A 2 to 3 second reach and a 2 to 3 second return, with a brief pause at the end.',
      notes: ['The point is the control, not the number of reps.', 'To make them harder, hold a light weight, add a band or move the limbs farther.'],
      prog: 'Add a hold, a light weight, or switch to a harder version (extended-leg dead bugs, bird dog with an elbow-to-knee crunch).'
    },
    mist: [
      ['Letting the lower back arch off the floor', 'The abs stop working.', 'Press your lower back gently into the floor and reduce the range.'],
      ['Rocking or twisting the hips', 'The trunk is not steady.', 'Slow down and shorten the reach.'],
      ['Moving too fast', 'Momentum replaces control.', 'Use a 2 to 3 second tempo.']
    ],
    stop: ['Pain in the lower back, a wrist or a knee.'],
    by: {}
  });

  G.family('vup', {
    label: 'V-up and hollow hold', kind: 'Compound: the whole front folds', motion: 'vup',
    idea: 'A V-up lifts your legs and your upper body at the same time so that your body makes a V. A hollow hold keeps your body in a shallow, banana-like shape. Both are tough exercises for the whole stomach.',
    feel: 'You should feel your stomach working hard. If your lower back arches, bend your knees or make the move smaller.',
    steps: [
      'Lie on your back with your arms stretched overhead and your legs straight and together.',
      'Press your lower back into the floor and tighten your stomach.',
      'Lift your arms, chest and legs at the same time, reaching your hands toward your toes. Your body makes a V.',
      'Pause for a second at the top.',
      'Lower slowly with control, without letting your lower back arch.'
    ],
    breathe: 'Breathe out as you fold up and breathe in as you lower.',
    load: 'Start with bent knees or a short hollow hold. Build up to straight-leg V-ups gradually.',
    i: {
      set: ['Arms overhead, legs together, the lower back pressed into the floor.'],
      steps: ['Lift the arms and legs together, reaching toward the toes.', 'Lower under control without arching.'],
      cues: ['Lower back down', 'Reach for the toes', 'Slow lowering']
    },
    a: {
      pos: 'A strong posterior pelvic tilt is the key: the hollow position shortens the distance from ribs to pelvis.',
      path: 'The arms and legs travel through the arc together, meeting over the hips. Lower to a hollow hold above the floor if you want to keep the tension.',
      brace: 'Maximum abdominal bracing with steady exhale on the way up.',
      tempo: 'A 1 to 2 second rise, a pause and a 3 second lowering.',
      notes: ['The hollow hold is the basic position of gymnastics and a good test of core strength.'],
      prog: 'Progress from tucked V-ups to straight-leg V-ups to a weighted version.'
    },
    mist: [
      ['Arching the lower back on the way down', 'The lower back takes strain.', 'Stop lower earlier, or bend your knees.'],
      ['Swinging with momentum', 'The abs do less.', 'Lift and lower slowly.']
    ],
    stop: ['Pain in the lower back or the neck.'],
    by: {}
  });

  G.family('carry', {
    label: 'Carry', kind: 'Full body: you walk while holding a weight', motion: 'carry', unit: 'carry', loadH: 'How far or how long',
    idea: 'A carry means picking up a heavy weight and walking with it. Your grip, shoulders, trunk and legs all work to keep you tall and steady. It is simple and very effective.',
    feel: 'You should feel your grip, forearms, upper back and trunk working. If your lower back feels strained, use a lighter weight.',
    steps: [
      'Pick the weight up with a flat back: bend your knees and hips, take hold and stand up tall.',
      'Stand tall with your shoulders pulled down and back, your ribs down and your stomach tight.',
      'Walk in a straight line with short, steady steps. Do not lean or let the weight pull you to one side.',
      'Keep your head up and breathe steadily.',
      'After the distance or time on your plan, stop, bend your knees and set the weight down.'
    ],
    breathe: 'Breathe steadily in small breaths; do not hold your breath.',
    load: 'Start with a weight you can carry for about 20 to 30 metres with good posture. Increase the load or the distance slowly.',
    i: {
      set: ['Tall posture, shoulders down and back, ribs stacked over the hips; the weight held close to the body.'],
      steps: ['Walk with short, steady steps and the posture of a tall statue.', 'If you carry on one side, do not lean away from the weight.', 'Set the weight down with a flat back.'],
      cues: ['Tall', 'Short, steady steps', 'Shoulders down', 'Do not lean']
    },
    a: {
      pos: 'Hold the weight so the load does not change your posture: at the sides (farmer), in the rack position (front rack), overhead (waiter) or on one side (suitcase). Keep the ribs down and the shoulder blades set.',
      path: 'Walk in a straight line with the hips level; carries with one side loaded demand a strong trunk to resist side bending.',
      brace: 'Brace lightly and breathe with steady, shallow breaths.',
      tempo: 'Moderate walking pace; the work is in holding the posture. Distances of 20 to 60 metres or 20 to 60 seconds per set.',
      notes: ['Chalk or straps change the grip challenge: use them on purpose.', 'Uneven carries (suitcase) are a good trunk exercise.'],
      prog: 'Increase load, then distance, then try asymmetrical or overhead carries.'
    },
    mist: [
      ['Leaning or slouching', 'The spine takes the load.', 'Stand tall and use a lighter weight.'],
      ['Taking long, fast steps', 'The weight swings and you lose control.', 'Take short, steady steps.'],
      ['Looking down', 'It rounds the upper back.', 'Look ahead.']
    ],
    stop: ['Pain in the lower back, the shoulders or the hands.'],
    by: {}
  });

  G.family('kbmob', {
    label: 'Kettlebell halo', kind: 'Mobility: the weight circles the head', motion: 'halo',
    idea: 'A kettlebell halo circles a kettlebell around your head. It loosens the shoulders and upper back and teaches you to keep your ribs down while your arms move.',
    feel: 'You should feel your shoulders and upper back loosen and your stomach work to keep your ribs down.',
    steps: [
      'Stand tall (or half-kneel) with your feet hip-width apart. Hold the kettlebell upside down by its handle (the horns), with the bell at your chest and your elbows pointing down.',
      'Tighten your stomach and glutes so your ribs stay down.',
      'Slowly move the kettlebell around the back of your head, keeping it close to your head and your elbows in a small circle.',
      'Bring it back to your chest.',
      'Do the same number of circles in each direction.'
    ],
    breathe: 'Breathe steadily the whole time.',
    load: 'Use a light kettlebell and do slow circles each way.',
    i: {
      set: ['Tall, glutes squeezed, ribs down, the bell upside down at your chest.'],
      steps: ['Circle the bell close to your head and keep your ribs down.', 'Keep your head still and your elbows in a small circle.', 'Reverse the direction after the set.'],
      cues: ['Ribs down', 'Keep it close', 'Slow circle', 'Glutes tight']
    },
    a: {
      pos: 'Half-kneeling reduces the temptation to lean back and makes the glutes and abs work. The wrists stay straight and the grip firm.',
      path: 'The bell travels in a small circle close to the head; the shoulder blades upwardly rotate and the thoracic spine extends a little while the lumbar spine stays neutral.',
      brace: 'Keep the ribs down; do not flare them as the arms go overhead.',
      tempo: 'Slow, 5 to 8 seconds per circle.',
      notes: ['It works as a warm-up for pressing.', 'If the bell touches your head, shorten the circle or use a lighter bell.'],
      prog: 'Use a heavier bell, or go slower, or do it half-kneeling.'
    },
    mist: [
      ['Arching the lower back and flaring the ribs', 'The back does the movement, not the shoulders.', 'Tighten your stomach and glutes.'],
      ['Letting the bell hit your head', 'It hurts and shows the circle is too big.', 'Use a lighter weight and a smaller circle.']
    ],
    stop: ['Pain in the shoulder or the neck.'],
    by: {}
  });

  G.family('neck', {
    label: 'Neck work', kind: 'Isolation: the neck holds or moves', motion: 'neck',
    idea: 'Neck exercises strengthen the muscles that hold your head up. Go very light and slow with these, because the neck is delicate.',
    feel: 'You should feel gentle work in the muscles around your neck, never pain or pins and needles.',
    steps: [
      'Sit or stand tall with your shoulders relaxed and down.',
      'Set up for your version (hand against your forehead or the side of your head, or a band around your head).',
      'Push your head gently into your hand (or against the band) without letting it move, and hold. Build the push up slowly over 2 to 3 seconds.',
      'Hold for 5 to 10 seconds, breathing normally.',
      'Release slowly and rest before you repeat on the other side.'
    ],
    breathe: 'Breathe normally throughout.',
    load: 'Use only a light push, about half of your effort. Do a few holds in each direction.',
    i: {
      set: ['Tall posture, relaxed shoulders, a neutral head.'],
      steps: ['Build the push slowly, hold, and release slowly.', 'Never push through pain or tingling.'],
      cues: ['Gentle', 'Slow build', 'Breathe']
    },
    a: {
      pos: 'Keep the head in a neutral position with the chin slightly tucked; the push is isometric, so nothing moves.',
      path: 'No range: it is a static hold in four directions (front, back and both sides).',
      brace: 'Keep the jaw relaxed and the breathing even.',
      tempo: 'Build the push over a few seconds, hold it briefly, then release over a few seconds.',
      notes: ['Dynamic neck work with weights is a specialist topic; start with isometrics.'],
      prog: 'Increase the hold time or the effort a little at a time.'
    },
    mist: [
      ['Pushing too hard too quickly', 'The neck is easy to strain.', 'Build the effort slowly and stay at about half effort.'],
      ['Holding your breath', 'It raises pressure in the head.', 'Breathe normally.']
    ],
    stop: ['Neck pain, dizziness, headache or tingling in the arms or hands.'],
    by: {}
  });
})(typeof window !== 'undefined' ? window : globalThis);
