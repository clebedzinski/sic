/* ============================================================================================
   SIC exercise guides - SINGLE-LEG, POWER, SHOULDER-HEALTH AND SPECIALTY families (v0.8.0):
   single-leg squats, adductors, Nordic curls, shin work, jumps, push press, rotator cuff, wrists, cleans, snatches, get-ups, and a catch-all for unique skills.
   Own-words instruction.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('sleg', {
    label: 'Single-leg squat', kind: 'Compound: one leg does everything', motion: 'sleg',
    idea: 'A single-leg squat lowers you down on one leg and stands back up. It builds strong legs, hips and balance, and shows any difference between your two sides.',
    feel: 'You should feel your thigh and glute of the standing leg working hard. If your knee hurts or caves in, use a box, a wall or a rail for help.',
    steps: [
      'Stand on one leg next to a wall or a rail you can touch for balance. Hold the other leg out in front of you or behind you, whichever feels steadier.',
      'Tighten your stomach, keep your chest up and your standing foot flat on the floor.',
      'Bend the knee of your standing leg and push your hips back, lowering as far as you can with control. Your knee follows the line of your toes.',
      'Stop before you lose your balance or your heel lifts. A box behind you is a good target to sit down to.',
      'Press through your whole foot and stand back up. Do all the reps on one leg, then switch.'
    ],
    breathe: 'Breathe in as you lower and breathe out as you stand.',
    load: 'Start with a box or a rail for help and just a few reps per leg. Aim for a smooth, controlled lowering; add depth before you add weight.',
    i: {
      set: ['A stable base: the whole foot on the floor, hips level, the free leg out in front (or behind) and a hand close to something steady.', 'Counterbalance with your arms out in front of you.'],
      steps: [
        'Lower on a vertical line with the knee over the middle of the foot.',
        'Go as deep as you can control, using a box to cap the depth.',
        'Stand up through the whole foot without letting the knee cave in.'
      ],
      cues: ['Whole foot down', 'Knee over toes', 'Arms forward for balance', 'Control the lowering']
    },
    a: {
      pos: 'The torso leans forward to keep the balance; the free leg acts as a counterweight and the arms reach forward. A heel lift or a plate under the heel can compensate for tight ankles.',
      path: 'Hips go back and down over the standing foot, the shin moves forward as far as the ankle allows, and the pelvis stays level. A full pistol squat needs ankle, hip and hamstring mobility as well as strength.',
      brace: 'Brace the trunk; keep the ribs down and the pelvis level; exhale through the ascent.',
      tempo: 'A 3 second lowering, a short pause and a smooth drive. Stop sets when the knee caves in or the heel lifts.',
      notes: ['Box squats on one leg let you set a depth that you can own.', 'Eccentric-only reps (lower slowly, stand up with two legs) are a strong first step.'],
      prog: 'Progress from assisted to box, then deeper and unassisted, then add a weight held at the chest.'
    },
    mist: [
      ['Letting the knee cave inward', 'The knee twists under body weight.', 'Push the knee out in line with your toes and use a box or support.'],
      ['Lifting the heel', 'You lose balance and load the knee.', 'Keep the whole foot down; try a small wedge under your heel.'],
      ['Dropping into the bottom', 'The joints take the shock.', 'Lower slowly and use a box.']
    ],
    stop: ['Pain in the knee or the hip.', 'You lose your balance and cannot control the fall.'],
    by: {}
  });

  G.family('adduct', {
    label: 'Adductor work', kind: 'Isolation: legs squeeze together', motion: 'adduct',
    idea: 'Adductor exercises squeeze your legs toward each other, training the muscles of your inner thighs. These muscles help you balance, change direction and keep your hips steady.',
    feel: 'You should feel your inner thighs working. Stop at any sharp pain in the groin.',
    steps: [
      'Set up for your version: sitting in the machine with the pads against the insides of your knees, or lying on your side with a bench or a partner holding your top leg, or squeezing a ball between your knees.',
      'Sit tall and set a light weight. Start with your legs apart only as far as is comfortable.',
      'Squeeze your legs together in a smooth, steady move until the pads (or your knees) meet.',
      'Pause for a second and feel your inner thighs tighten.',
      'Open your legs again slowly, under control.'
    ],
    breathe: 'Breathe out as you squeeze and breathe in as you open.',
    load: 'Start light: a groin strain is easy to get. Use a weight that lets you do smooth reps.',
    i: {
      set: ['Back against the pad, feet on the plates, legs set at a comfortable width.'],
      steps: ['Squeeze the legs together smoothly.', 'Pause and then open the legs slowly; do not let the weight drag your legs apart.'],
      cues: ['Squeeze smoothly', 'Open slowly', 'Start narrow, not at your widest']
    },
    a: {
      pos: 'Choose a start width that is comfortable: the very wide start puts the adductors at a long length under load, so build up gradually. Keep the pelvis still.',
      path: 'The legs move through the frontal plane between a comfortable open position and midline. Return under control.',
      brace: 'Keep the trunk quiet; exhale as you squeeze.',
      tempo: 'A 1 to 2 second squeeze, a 1 second pause and a 2 to 3 second return.',
      notes: ['The Copenhagen plank and side-lying versions work the adductors with body weight and are good for groin strength.'],
      prog: 'Add load in small steps; increase the range slowly.'
    },
    mist: [
      ['Starting with the legs wide open under a heavy weight', 'It strains the groin.', 'Start narrower and use a lighter weight.'],
      ['Letting the weight pull the legs open quickly', 'You lose the lowering and risk a strain.', 'Open slowly.']
    ],
    stop: ['A sharp pain in the groin or the inner thigh.'],
    by: {
      mch: {
        get: ['Adjust the machine so that the pads rest on the insides of your knees and your starting width is comfortable. Set a light weight.'],
        put: ['Return the pads slowly to the start and let the weight rest before you get out.']
      }
    }
  });

  G.family('nordic', {
    label: 'Nordic hamstring curl', kind: 'Isolation: the hamstrings resist a fall', motion: 'nordic',
    idea: 'A Nordic curl has you kneel with your ankles held down and lower your body forward as slowly as you can. It is a very strong exercise for the hamstrings and helps protect them from injury.',
    feel: 'You should feel your hamstrings working hard to slow you down. It is demanding; stop short of a cramp or a pulling feeling.',
    steps: [
      'Kneel on a soft mat with your ankles held down firmly (by a partner, or hooked under a sturdy bar or a heavy piece of furniture). Your body is upright and in a straight line from your knees to your head.',
      'Cross your arms over your chest or hold them in front of you, ready to catch yourself.',
      'Squeeze your glutes and slowly lean forward, keeping your body in a straight line from the knees to your head. Resist the fall with your hamstrings for as long as you can.',
      'When you cannot hold any longer, catch yourself with your hands in a push-up position.',
      'Push off the floor with your hands to help you back to the start and repeat.'
    ],
    breathe: 'Breathe steadily and do not hold your breath.',
    load: 'Start with a few slow reps. Add a rep, or more control, over time. This is hard, so do not do it when you are very tired.',
    i: {
      set: ['The ankles are held firmly, the knees are on padding, and the body is tall with the glutes tight.'],
      steps: ['Lower forward in a straight line from the knees to the head, resisting with the hamstrings.', 'Catch yourself with your hands as late as you can.', 'Use your hands to push back to the start.'],
      cues: ['Straight from the knees', 'Slow as you can', 'Squeeze the glutes', 'Catch with your hands']
    },
    a: {
      pos: 'A straight line from the knees to the head with the glutes tight and the hips extended; bending at the hips (piking) shortens the lever and makes it much easier.',
      path: 'Lower until the hamstrings can no longer hold; the range increases with practice. The return can be assisted by the arms at first.',
      brace: 'Keep the trunk braced and the neck neutral.',
      tempo: 'Aim for 3 to 6 seconds to lower. Use low volume (just a few reps) because soreness can be significant.',
      notes: ['A band attached overhead can assist the return; a slow eccentric is the main goal.', 'Start with a low volume: the soreness can be high, and the hamstrings need time.'],
      prog: 'Increase range, slow the lowering, use less hand assist on the way up.'
    },
    mist: [
      ['Bending at the hips', 'It makes the exercise much easier and takes the work away from the hamstrings.', 'Keep your body straight from the knees to the head.'],
      ['Dropping quickly', 'You lose the slow lowering that does the work.', 'Slow down, or use a band for assistance.'],
      ['Poorly anchored ankles', 'You can slip and fall.', 'Check the anchor before you start.']
    ],
    stop: ['A sudden pull or sharp pain in the hamstring.', 'Pain behind the knee.'],
    by: {}
  });

  G.family('ankle', {
    label: 'Ankle and shin work', kind: 'Isolation: the ankle moves', motion: 'ankle',
    idea: 'Ankle and shin exercises train the small muscles that hold up your foot and steer your ankle, such as the muscle on the front of your shin. They help your balance, your running and your landings.',
    feel: 'You should feel the muscles on the front of your shin or around the ankle working. Mild burning is normal.',
    steps: [
      'Set up for your version: leaning against a wall with your feet a step away from it, or sitting with a band around your foot.',
      'Keep your legs straight and your body in a straight line.',
      'Lift the front of your feet (your toes) up toward your shins as far as you can, keeping your heels on the floor.',
      'Pause for a second at the top.',
      'Lower slowly and repeat.'
    ],
    breathe: 'Breathe steadily throughout.',
    load: 'Start with body weight and higher reps; step your feet farther from the wall to make it harder.',
    i: {
      set: ['Back against the wall, feet hip-width apart and one to two feet away from the wall, legs straight.'],
      steps: ['Lift the toes up as high as you can with the heels down.', 'Pause at the top and lower slowly.'],
      cues: ['Toes up', 'Heels down', 'Slow lowering']
    },
    a: {
      pos: 'Feet farther from the wall make the lever longer and the movement harder. Keep the hips and trunk fixed.',
      path: 'The foot moves through its full dorsiflexion range, with no movement from the knees or the hips.',
      brace: 'Stay braced and steady.',
      tempo: 'A 1 to 2 second lift, a 1 second pause and a 2 to 3 second lowering.',
      notes: ['The tibialis anterior protects the shins and supports the arch; a regular dose helps runners.'],
      prog: 'Increase reps, then step farther from the wall, then add resistance with a band or a light weight on the foot.'
    },
    mist: [
      ['Bending the knees or hips to cheat', 'The shin muscles do less.', 'Keep your legs straight and the body still.'],
      ['Rushing', 'You lose the lowering and the burn.', 'Take 2 to 3 seconds to lower.']
    ],
    stop: ['Sharp pain along the shin bone.'],
    by: {}
  });

  G.family('jump', {
    label: 'Jump', kind: 'Power: you leave the ground', motion: 'jump',
    idea: 'A jump trains your body to produce force quickly. You bend, explode off the floor, and land softly. Jumps build power and make your legs more elastic, but only work if each rep is fresh and crisp.',
    feel: 'You should feel quick, springy power in your legs and hips, not a grind. If you feel tired and slow, stop the set.',
    steps: [
      'Stand with your feet about shoulder-width apart on a firm, flat surface with enough space around you (a box, if you use one, is placed on a non-slip floor and is stable).',
      'Bend your knees and hips quickly into a quarter squat, swinging your arms back.',
      'Explode upward by driving your feet into the floor and swinging your arms up. Extend your hips, knees and ankles fully.',
      'Land softly on the middle of your feet, bending your knees and hips to absorb the impact. Your knees stay in line with your toes.',
      'Pause for a second, reset and jump again. Stop before you feel tired.'
    ],
    breathe: 'Breathe in before the jump and breathe out as you take off, or as you land.',
    load: 'Keep the reps low, with a full rest between sets. Quality matters more than numbers. Choose a box height you can land on in a quarter squat.',
    i: {
      set: ['A stable, non-slip floor and clear space. Feet about shoulder-width apart.', 'Wear flat, supportive shoes.'],
      steps: [
        'Dip quickly and swing the arms back, then jump as high or as far as you can.',
        'Land softly with bent knees and hips, in a quiet, balanced position.',
        'Reset fully between reps; stop the set when your landing gets noisy.'
      ],
      cues: ['Quick dip', 'Explode', 'Land quietly', 'Knees over toes', 'Reset']
    },
    a: {
      pos: 'Take off from a quarter squat position with the shins tilted forward and the arms back. The landing position is the same as the takeoff position: hips back, chest up, whole foot down.',
      path: 'Triple extension (ankle, knee and hip) on takeoff, with an arm swing; the landing absorbs force by bending the ankle, knee and hip in sequence. For box jumps, land on the box in a quarter squat and step down; do not jump down.',
      brace: 'Brace the trunk before takeoff and keep it stiff on landing.',
      tempo: 'Maximal intent on every rep; take enough rest to keep every jump crisp (30 to 60 seconds between sets).',
      notes: ['Step down from boxes instead of jumping down to save the Achilles tendon and the knees.', 'Landing mechanics are a skill: practice landing before you add height or distance.'],
      prog: 'Progress from stepping and small hops to jumps, then box or broad jumps, then single-leg jumps.'
    },
    mist: [
      ['Landing stiff-legged', 'The knees and back take the shock.', 'Land softly with bent knees and hips.'],
      ['Letting the knees cave in on landing', 'It twists the knees.', 'Keep the knees in line with your toes.'],
      ['Jumping onto a box that is too high', 'You may land in a deep squat or miss.', 'Choose a height you can land on in a quarter squat.'],
      ['Jumping when tired', 'Form falls apart and injury risk rises.', 'Stop the set when the jumps get slow or noisy.']
    ],
    stop: ['Pain in the knee, the Achilles tendon or the heel.', 'Dizziness or a feeling that you might fall.'],
    by: {}
  });

  G.family('pushpress', {
    label: 'Push press and thruster', kind: 'Power: legs launch the weight overhead', motion: 'pushpress',
    idea: 'A push press uses a quick dip and drive with your legs to launch a weight from your shoulders up overhead. Your arms finish the lift. It lets you lift more than a strict press and trains power.',
    feel: 'You should feel your legs drive the weight and your shoulders and triceps finish it. Keep your ribs down so that your lower back does not take over.',
    steps: [
      'Hold {w} at your shoulders with your elbows slightly in front of you. Stand with your feet about hip-width apart.',
      'Tighten your stomach and glutes. Dip a few inches by bending your knees only, keeping your torso upright.',
      'Drive your legs up fast. As the weight moves, press it straight overhead and move your head slightly forward.',
      'Finish with your arms straight and the weight over your ears, standing tall.',
      'Lower the weight back to your shoulders, absorbing it with your knees, and reset.'
    ],
    breathe: 'Breathe in at the top of the dip, hold during the drive and press, and breathe out at the top.',
    load: 'Start light. A good weight lets you do fast, clean reps. This lift is about speed, so stop when the reps slow down.',
    i: {
      set: ['The weight in the rack position, forearms vertical, glutes tight, ribs down.'],
      steps: ['Dip straight down a few inches with a vertical torso.', 'Drive with the legs and press the weight overhead as it leaves the shoulders.', 'Finish with the arms locked out and lower with a soft knee bend.'],
      cues: ['Dip and drive', 'Vertical torso', 'Legs first, then arms', 'Lock out overhead']
    },
    a: {
      pos: 'Rack position with the forearms vertical and the weight on the shoulders. Keep the shins vertical in the dip and the torso upright.',
      path: 'A short, vertical dip (about 10 to 15 percent of body height), a rapid triple extension and an overhead lockout; do not lean back. A thruster adds a full front squat before the drive.',
      brace: 'Tight trunk, ribs down, with a breath held through the drive.',
      tempo: 'Explosive drive, controlled lowering. Low to moderate reps work well.',
      notes: ['Use the legs to start the movement, not to finish it.', 'A thruster combines a front squat and a press and is good for conditioning at lower weights.'],
      prog: 'Increase load slowly; keep the dip shallow and the drive fast.'
    },
    mist: [
      ['Dipping too deep or leaning forward', 'The drive is lost and the back takes strain.', 'Dip a few inches with a vertical torso.'],
      ['Pressing too early', 'The legs do not help.', 'Wait for the legs to drive the weight up, then press.'],
      ['Leaning back at the top', 'The lower back takes strain.', 'Finish tall with the ribs down.']
    ],
    stop: ['Pain in the lower back or the shoulder.'],
    by: {}
  });

  G.family('rotcuff', {
    label: 'Rotator cuff work', kind: 'Isolation: the shoulder rotates', motion: 'rotcuff',
    idea: 'Rotator cuff exercises rotate your upper arm in the shoulder socket against light resistance. They train the small muscles that keep the shoulder joint centred, which helps protect your shoulders when you press and pull.',
    feel: 'You should feel a mild work in the back of the shoulder or the shoulder blade. It should never be sharp.',
    steps: [
      'Set up for your version: standing with a band anchored at elbow height, or lying on your side holding a very light dumbbell.',
      'Tuck your elbow against your side (a small towel under it helps) with your elbow bent at 90 degrees and your forearm pointing straight ahead.',
      'Rotate your forearm away from your stomach, like opening a door, keeping your elbow against your side.',
      'Pause for a second when your forearm is about 30 to 45 degrees past straight ahead.',
      'Return slowly and repeat, then switch arms.'
    ],
    breathe: 'Breathe steadily throughout.',
    load: 'Use a very light weight (0.5 to 3 kg or a light band), with slow reps on each arm. More weight does not make this better.',
    i: {
      set: ['Elbow against the ribs at 90 degrees, the wrist straight, the shoulder down.'],
      steps: ['Rotate the forearm outward with the elbow in place.', 'Pause and return slowly.'],
      cues: ['Elbow pinned', 'Open the door', 'Light and slow']
    },
    a: {
      pos: 'A towel roll under the elbow keeps it slightly away from the ribs and encourages the right muscles to work. Keep the shoulder blade stable.',
      path: 'External rotation from neutral to about 45 to 60 degrees; the elbow does not move.',
      brace: 'Keep the trunk still and the shoulder down.',
      tempo: 'A 2 second turn out, a 1 second pause and a 3 second return.',
      notes: ['Light resistance is correct; these muscles are small.', 'Include these in warm-ups before pressing, or as a regular shoulder-health routine.'],
      prog: 'Increase reps first, then use a slightly heavier band or weight.'
    },
    mist: [
      ['Using a weight that is too heavy', 'Bigger muscles take over.', 'Use a light weight and slow reps.'],
      ['Letting the elbow drift away from the side', 'It turns the move into a lateral raise.', 'Keep the elbow pinned or use a towel roll.']
    ],
    stop: ['Pinching or sharp pain in the shoulder.'],
    by: {
      band: {
        get: ['Anchor the band at about elbow height on a solid post or a door anchor and stand side-on to it, holding the other end with the arm farthest from the anchor.'],
        put: ['Let the band return slowly. Do not let go suddenly.']
      },
      db: {
        get: ['Lie on your side with your head on your lower arm and your top elbow resting on your side; hold a very light dumbbell.']
      },
      cable: {
        get: ['Set the cable at elbow height with a single handle. Stand side-on to the machine and hold the handle with the arm farthest from the stack.']
      }
    }
  });

  G.family('wrist', {
    label: 'Wrist and forearm', kind: 'Isolation: the wrist bends', motion: 'wristcurl',
    idea: 'Wrist exercises bend your wrist up and down against a light weight, which trains your forearm muscles and your grip. Strong forearms help with every pulling exercise.',
    feel: 'You should feel your forearms burn. Stop at sharp pain in the wrist or elbow.',
    steps: [
      'Sit with your forearms resting on your thighs (or on a bench), with your hands hanging over your knees and your palms facing up (or down for the reverse version). Hold {w}.',
      'Let your wrists open so the weight rolls toward your fingertips, then close your hand around it.',
      'Curl your wrists up as high as you can, keeping your forearms still.',
      'Pause for a second at the top.',
      'Lower slowly until your wrists bend back down.'
    ],
    breathe: 'Breathe steadily throughout.',
    load: 'Use a light weight and slow reps. The forearms are strong and respond to higher reps.',
    i: {
      set: ['Forearms supported on your thighs or a bench, wrists past the edge, palms up (curl) or down (extension).'],
      steps: ['Curl the wrists up through the full range with the forearms still.', 'Lower slowly into a full stretch.'],
      cues: ['Forearms still', 'Full range', 'Slow lowering']
    },
    a: {
      pos: 'The forearm is supported all the way from the elbow to the wrist; the wrist hangs over the edge.',
      path: 'Wrist flexion (palms up) or extension (palms down) through the full range; a small finger roll at the bottom increases the range.',
      brace: 'Keep the trunk still; breathe steadily.',
      tempo: 'A 1 to 2 second curl and a 2 to 3 second lowering. Higher reps work well.',
      notes: ['The extensor muscles on the top of the forearm are smaller; use a lighter weight for them.', 'Heavy grip work such as carries and hangs also builds the forearms.'],
      prog: 'Increase reps, then load in small steps.'
    },
    mist: [
      ['Using too much weight', 'The wrist takes the strain and the movement shrinks.', 'Use a light weight.'],
      ['Lifting the forearms off the support', 'The shoulders and arms help.', 'Keep the forearms still.']
    ],
    stop: ['Sharp wrist or elbow pain.', 'Tingling in the hand.'],
    by: {}
  });

  G.family('clean', {
    label: 'Clean', kind: 'Power: the weight is pulled to the shoulders', motion: 'clean',
    idea: 'A clean pulls a weight from the floor (or the hang position at the thighs) up to your shoulders in one fast movement. It trains explosive power in your hips, legs and back. It takes practice, so start light and learn the movement first.',
    feel: 'You should feel your legs and hips drive the weight and your back and shoulders catch it. If your arms do the work, you are pulling too early.',
    steps: [
      'Stand with your feet hip-width apart and {w} in front of your thighs (the hang position), with your arms straight and your back flat.',
      'Hinge your hips back and let {w} slide down to just above your knees, keeping your back flat.',
      'Drive your hips forward hard and stand up tall. {W} travels up close to your body.',
      'As it rises, bend your elbows and pull yourself under it, bending your knees to catch it at your shoulders.',
      'Stand up fully, then lower it back to your thighs with control and reset for the next rep.'
    ],
    breathe: 'Breathe in and brace before each rep and breathe out after the catch.',
    load: 'Start very light and learn the movement with a broomstick or a very light weight. Keep the reps few in each set, with good form, resting well between sets.',
    i: {
      set: ['The weight at the thighs, a flat back, the chest up, the lats tight, the arms straight.'],
      steps: ['Hinge back to just above the knees.', 'Extend explosively, keeping the weight close to the body.', 'Pull under and catch the weight at the shoulders in a quarter squat.', 'Stand tall and lower with control.'],
      cues: ['Hinge, jump, catch', 'Keep it close', 'Arms stay straight until the hips are open', 'Quick elbows']
    },
    a: {
      pos: 'Start from a hang position with the shoulders just in front of the weight, the lats tight and the spine neutral.',
      path: 'The first pull is a hinge; the second pull is a violent hip extension with a shrug; the third pull is a fast drop under the weight to catch it in the rack position. The weight stays close to the body.',
      brace: 'Brace hard before each rep and keep the trunk stiff through the pull.',
      tempo: 'Fast and crisp: low reps with a long rest between sets.',
      notes: ['Learn the movement with the hang position first, then from the floor.', 'Kettlebell and dumbbell cleans are good ways to learn the hip drive before moving to a barbell.'],
      prog: 'Increase the weight slowly once the technique is consistent.'
    },
    mist: [
      ['Pulling with the arms early', 'The hips do not drive and the bar swings away.', 'Keep the arms straight until the hips are open.'],
      ['Letting the weight swing away from the body', 'It crashes into your shoulders and strains the back.', 'Keep the weight close and pull under it.'],
      ['Catching the weight with the elbows low', 'The weight rolls forward and hurts the wrists.', 'Get the elbows up and forward quickly.']
    ],
    stop: ['Pain in the wrists, the lower back or the shoulders.', 'The weight crashes onto your collarbone or forearm: stop and reset.'],
    by: {
      kb: {
        get: ['Stand with the kettlebell on the floor between your feet, hinge and take the handle with one hand. Keep your back flat.'],
        put: ['Lower the bell from the rack position to your hip, hinge, and set it on the floor.']
      },
      db: {
        get: ['Pick the dumbbell up from the floor with a flat back, or hold it at your thighs.']
      },
      bb: {
        get: ['Stand with the bar over your mid-foot, hinge and grip it just outside your legs. Check that the plates are secured with collars.'],
        put: ['Lower the bar from your shoulders to your thighs and then to the floor, always under control.']
      }
    }
  });

  G.family('snatch', {
    label: 'Snatch', kind: 'Power: the weight is pulled overhead', motion: 'snatch',
    idea: 'A snatch pulls a weight from the floor (or the hang position) all the way overhead in one fast movement. It trains explosive power and coordination. Start light, and learn it from a coach if you can.',
    feel: 'You should feel your hips and legs explode and your shoulders and trunk lock the weight overhead. If your arms do the work, pull later and drive harder with your hips.',
    steps: [
      'Stand with your feet hip-width apart and {w} in front of your thighs (the hang position), with your arms straight and your back flat.',
      'Hinge your hips back and let {w} slide down to just above your knees.',
      'Drive your hips forward hard and stand up tall. {W} travels up close to your body.',
      'As it rises, punch your hand (or hands) through to the overhead position, and move your body under it so that your arm is locked out straight over your shoulder.',
      'Stand tall with the weight overhead and then lower it back to your thighs with control.'
    ],
    breathe: 'Breathe in and brace before each rep and breathe out when the weight is locked out.',
    load: 'Start very light. Keep the reps few in each set, resting well between sets, and stop when the reps get sloppy.',
    i: {
      set: ['The weight at the thighs, a flat back, the chest up, the lats tight and the arms straight.'],
      steps: ['Hinge back to above the knees.', 'Extend explosively, keeping the weight close.', 'Punch up and lock the arm out overhead.', 'Lower with control back to the thighs.'],
      cues: ['Hips do the work', 'Keep it close', 'Punch through', 'Lock out over the shoulder']
    },
    a: {
      pos: 'Start from the hang position with the shoulders in front of the weight, the lats tight and the spine neutral. A kettlebell snatch is a one-arm, swing-based movement with a different feel from a barbell snatch.',
      path: 'The weight travels close to the body in a vertical path and finishes over the shoulder with a locked elbow. The wrist is straight and the weight stays in a stable overhead position.',
      brace: 'Brace before each rep and keep the trunk stiff at the top.',
      tempo: 'Fast and crisp: low reps with a long rest between sets.',
      notes: ['A kettlebell snatch has a "punch" at the end to prevent the bell from slamming into the forearm.', 'Learn the movement with a light weight and practise often.'],
      prog: 'Increase the weight slowly once the technique is consistent.'
    },
    mist: [
      ['Pulling with the arm', 'The hips do not drive the weight.', 'Let the hips do the work and pull late.'],
      ['Letting the weight swing away from the body', 'It crashes down and strains the back and shoulder.', 'Keep it close and punch it up.'],
      ['Bending the elbow overhead', 'The weight is unstable.', 'Lock out the elbow with the weight over your shoulder.']
    ],
    stop: ['Pain in the shoulder, the wrist or the lower back.'],
    by: {
      kb: {
        get: ['Stand with the kettlebell on the floor in front of you, hinge and take the handle with one hand, keeping your back flat.'],
        put: ['Lower the bell from overhead to your shoulder, then to your hip, and then to the floor, under control.']
      },
      db: {
        get: ['Pick the dumbbell up from the floor with a flat back, holding it in one hand.']
      }
    }
  });

  G.family('getup', {
    label: 'Get-up', kind: 'Full body: floor to standing and back', motion: 'getup',
    idea: 'A get-up takes you from lying on the floor to standing, while you keep a weight (or your fist) steady above you. It is slow, careful and works your shoulders, trunk and hips together.',
    feel: 'You should feel your shoulder working to keep the weight steady and your trunk and hips working as you stand. Go slowly.',
    steps: [
      'Lie on your back with the weight in one hand and your arm straight up toward the ceiling. Bend the knee on the weight side and plant the foot, and put the other arm out to the side.',
      'Roll up on to your other elbow, then to your other hand, keeping your eyes on the weight.',
      'Lift your hips and slide your straight leg back underneath you so that you are kneeling on one knee with the weight still overhead.',
      'Stand up from that kneeling position, keeping the weight steady above you.',
      'Reverse the steps slowly to lie back down, then repeat on the other side.'
    ],
    breathe: 'Breathe steadily; do not hold your breath.',
    load: 'Start with no weight (a fist or a shoe balanced on your fist) and learn each step. Add a light weight only when you can do every step smoothly.',
    i: {
      set: ['Lying on your back, the weight arm straight up, the same-side knee bent and foot planted.'],
      steps: ['Roll to the elbow, then to the hand, with the weight steady overhead.', 'Bridge the hips and sweep the leg back to kneel.', 'Stand up, pause and reverse each step.'],
      cues: ['Eyes on the weight', 'Arm vertical', 'Slow and steady', 'Pause at each step']
    },
    a: {
      pos: 'The weight arm stays vertical (a straight line from the hand to the shoulder) in every position. Each step has a stable position that you can pause in.',
      path: 'Floor, elbow, hand, bridge, leg sweep, half-kneeling, standing; then reverse. The weight does not travel; the body moves around it.',
      brace: 'Brace the trunk at every transition and keep the shoulder packed.',
      tempo: 'Slow: 20 to 40 seconds per rep. Do only a few reps per side.',
      notes: ['Practise without weight first.', 'A shoe on the fist is a good teacher of keeping the arm steady.'],
      prog: 'Add a light kettlebell once the unweighted version is smooth.'
    },
    mist: [
      ['Rushing the steps', 'You lose control and balance.', 'Pause at each position.'],
      ['Letting the weight arm bend or drift', 'The shoulder takes strain.', 'Keep the arm vertical and straight.'],
      ['Using a weight that is too heavy', 'The movement becomes a struggle.', 'Start without weight.']
    ],
    stop: ['Pain in the shoulder or the wrist.', 'Dizziness when you stand.'],
    by: {}
  });

  // a base for unique skills: each of these has its own text (the entry's `ov`); this is only the safety net when one has none
  G.family('special', {
    label: 'Specialty movement', kind: 'Specialty movement', motion: 'generic',
    idea: 'This is a specialty movement with its own technique. Learn it slowly with a light load, and ask a coach or an experienced lifter to watch your first few sets.',
    feel: 'You should feel the muscles listed above working. A sharp or pinching pain means stop.',
    steps: [
      'Start with no weight, or the lightest weight you have, until the movement feels smooth.',
      'Set up carefully: the same stance and body position every rep.',
      'Move slowly and keep your back flat and your trunk tight.',
      'Stop the set when your form changes, not when you collapse.',
      'Finish by putting the weight down under control.'
    ],
    breathe: 'Breathe out while you push or pull, and in on the way back. Never hold your breath for long.',
    load: 'Start light and add a little at a time. Leave a couple of good reps in the tank on every set.',
    i: {
      set: ['The same stance and grip every rep, a braced trunk and a neutral spine.'],
      steps: ['Move through the range you can control.', 'Pause briefly at the end of each rep.', 'Stop when the form slips.'],
      cues: ['Slow and controlled', 'Same setup every rep', 'Stop when form slips']
    },
    a: {
      pos: 'Make the setup identical every set: grip, stance and a braced trunk.',
      path: 'Choose a range of motion you can own under load and use it every rep.',
      brace: 'Brace the trunk and breathe in a pattern you can repeat.',
      tempo: 'Controlled, with a few reps left in the tank on every set.',
      notes: ['Track the load, reps and effort so that you can progress on purpose.'],
      prog: 'Change one thing at a time: reps, then load, then range.'
    },
    mist: [
      ['Rushing the reps', 'Speed hides weak positions.', 'Slow down and control each phase.'],
      ['Adding weight too early', 'It breaks your form.', 'Make the light version smooth first.']
    ],
    stop: [],
    by: {}
  });
})(typeof window !== 'undefined' ? window : globalThis);
