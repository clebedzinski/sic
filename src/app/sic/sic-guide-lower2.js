/* ============================================================================================
   SIC exercise guides - GLUTES, HAMSTRINGS, QUADS AND CALVES (v0.8.0): hip thrust, bridge, glute kicks, hip abduction, leg curls, leg extensions, wall sit, calf raises, pull-through, swing, side lunge.
   Own-words instruction.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('hipthrust', {
    label: 'Hip thrust', kind: 'Compound: hips push up', motion: 'hipthrust',
    idea: 'A hip thrust lifts your hips up by squeezing your glutes while your upper back rests on a bench. It is one of the most direct ways to train the glutes, and the weight sits on your hips, so it is easy on your back.',
    feel: 'Your glutes should do the work. If your hamstrings cramp, move your feet a little closer; if your thighs burn, move them a little farther away.',
    steps: [
      'Sit on the floor with your upper back (just below your shoulder blades) resting against the edge of a stable bench. Plant your feet flat on the floor about hip-width apart, with your knees bent.',
      'Tuck your chin slightly so you look forward and down toward your knees, not up at the ceiling.',
      'Push through your whole foot and lift your hips until your thighs are level with the floor and your shins are close to vertical. Your body makes a straight line from your shoulders to your knees.',
      'Squeeze your glutes hard at the top for a second, with your ribs pulled down so your lower back does not arch.',
      'Lower your hips slowly until they are just above the floor, then drive up again.'
    ],
    breathe: 'Breathe in at the bottom and breathe out as you drive up.',
    load: 'Start with only your body weight and learn to squeeze at the top. Add weight in small steps. A good weight lets you do steady reps with a pause at the top and with your lower back staying quiet.',
    i: {
      set: ['Shoulder blades on the bench edge, feet flat and about hip-width apart, so that the shins are vertical at the top.', 'Chin tucked, ribs down, eyes on a point in front of you.'],
      steps: [
        'Brace your trunk and tuck your chin before you push.',
        'Drive through the whole foot (heels and the ball of the foot) until your hips are fully extended and your shins are vertical.',
        'Stop at the top with your ribs down and your glutes squeezed; do not push into an arched lower back.',
        'Lower under control and keep your upper back on the bench.'
      ],
      cues: ['Chin tucked', 'Ribs down', 'Shins vertical at the top', 'Squeeze the glutes', 'Whole foot pushing']
    },
    a: {
      pos: 'Place the shoulder blades on the bench so that the bench edge sits just under them. Foot distance is the main adjustment: it should leave your shins vertical at lockout. Toes can be turned out slightly. Keep the pelvis in a slight posterior tilt with the ribs down for the whole set.',
      path: 'The hips move up and down in a vertical path, with the trunk rotating around the bench edge. At the top, the hips and ribs stay locked and the glutes are at full contraction. Do not chase height by extending the lower back; end the rep when the hips are fully open.',
      brace: 'Inhale and brace before the lift, hold through the drive, and exhale at the top while you keep the ribs down. Think of it as a posterior pelvic tilt that you hold, not a back bend.',
      tempo: 'A fast, smooth drive up, a 1 to 2 second squeeze at the top, and a 2 to 3 second lowering. Stop sets a rep or two before your form changes.',
      notes: [
        'Because the strongest position is at the top, you can use heavier loads than in most hip exercises; pad the bar well so it does not bruise your hip bones.',
        'A single-leg version lets you find and fix a weaker side with lighter weight.',
        'A pause of 1 to 2 seconds at the top removes momentum and makes the glutes do the work.'
      ],
      prog: 'Add load in small steps once you can pause for two seconds at every rep. Then try single-leg versions or a slower lowering phase.'
    },
    mist: [
      ['Arching the lower back at the top', 'The back, not the glutes, finishes the rep, and the lower back takes the strain.', 'Tuck your chin, pull your ribs down and stop when your hips are in line with your thighs.'],
      ['Feet too close or too far away', 'Too close and the front of the thighs take over; too far and the hamstrings cramp.', 'Move your feet until your shins are vertical at the top.'],
      ['Pushing through the toes', 'The weight shifts forward and the glutes do less of the work.', 'Push through the whole foot, with the heels pressing firmly.'],
      ['Looking up at the ceiling', 'It tips the head back and encourages the back to arch.', 'Keep your chin tucked and look forward and down.'],
      ['Letting the knees cave in', 'The knees twist and the glutes lose tension.', 'Push your knees out slightly so they follow your toes.']
    ],
    stop: ['Pain in the lower back (not tiredness in the glutes).', 'Sharp pain in the front of the hip or a hamstring pull.'],
    by: {
      bb: {
        get: ['Set a bench against a wall or something solid so that it cannot slide. Sit on the floor in front of it, roll the loaded bar over your legs to your hips and cushion it with a thick pad or a folded towel.', 'Hold the bar with both hands, plant your feet and lean your upper back on the bench.'],
        put: ['Lower your hips, hold the bar with both hands, and roll it off your hips onto the floor. Do not let it drop.']
      },
      db: {
        get: ['Set a bench against a wall or something solid so that it cannot slide. Sit on the floor in front of it and rest one dumbbell across your hips, with both hands holding it in place.'],
        put: ['Lower your hips and set the dumbbell back on the floor next to you; do not drop it.']
      },
      mch: {
        get: ['Adjust the machine so the pad sits across your hips and your back rests where the machine puts it. Check that your feet land flat on the foot plate with your knees bent.'],
        put: ['Finish with the weight under control and let the machine settle before you get out.']
      }
    }
  });

  G.family('bridge', {
    label: 'Glute bridge', kind: 'Compound: hips push up', motion: 'bridge',
    idea: 'A glute bridge is a hip thrust done lying on the floor. You lift your hips by squeezing your glutes and the floor holds your back. It is a safe way to learn how to use your glutes.',
    feel: 'Your glutes should do the lifting. If your lower back or hamstrings take over, move your feet closer and squeeze your glutes harder.',
    steps: [
      'Lie face-up with your knees bent and both feet flat on the floor, about hip-width apart, with your heels roughly a hand-length from your fingertips.',
      'Rest your arms on the floor by your sides and take a breath. Press your lower back lightly into the floor.',
      'Push through your whole foot and lift your hips until your body makes a straight line from your shoulders to your knees.',
      'Squeeze your glutes hard at the top for a second. Do not push your hips higher by arching your lower back.',
      'Lower your hips slowly until they almost touch the floor and repeat.'
    ],
    breathe: 'Breathe out as you lift your hips and breathe in as you lower.',
    load: 'Start with your body weight and slow reps. Make it harder by pausing at the top, lifting one foot, or adding weight (a vest or a plate on the hips).',
    i: {
      set: ['Feet flat, hip-width apart, shins close to vertical at the top; heels roughly a hand-length from your fingertips.', 'Ribs down and a slight tuck of the pelvis before you push.'],
      steps: [
        'Press your lower back into the floor and tuck your pelvis slightly before you lift.',
        'Drive through the heels and the whole foot until your hips are fully extended.',
        'Squeeze your glutes at the top without arching the lower back.',
        'Lower under control until the hips almost touch the floor.'
      ],
      cues: ['Ribs down', 'Push through the heels', 'Squeeze the glutes', 'Line from shoulders to knees', 'Slow lowering']
    },
    a: {
      pos: 'Feet at a distance that puts the shins vertical at the top, so the hamstrings stay quiet and the glutes carry the work. Keep a slight posterior pelvic tilt with the ribs stacked over the pelvis.',
      path: 'Hips rise in a vertical line to full extension and return without resting on the floor between reps. The range ends where the pelvis and thighs form a straight line; going beyond that is lumbar extension, not hip extension.',
      brace: 'Brace lightly, exhale to bring the ribs down, and hold that position through the whole set; squeezing the glutes before you lift sets the pattern.',
      tempo: 'Drive up in about 1 second, pause for 1 to 2 seconds, and lower in 2 to 3 seconds. Because bodyweight bridges are light, use the pause and single-leg versions to make the set hard.',
      notes: ['Single-leg bridges and feet-elevated bridges are good progressions before you move to loaded hip thrusts.', 'If the hamstrings cramp, bring the feet in closer and press through the heel.'],
      prog: 'Progress from two-leg bridge to a paused bridge, then a single-leg bridge, then a loaded or feet-elevated version.'
    },
    mist: [
      ['Arching the lower back at the top', 'The lower back, not the glutes, does the finishing work.', 'Tuck your pelvis slightly and stop when your hips are in line with your thighs.'],
      ['Pushing through the toes', 'It shifts the work to the front of the thigh.', 'Press through the whole foot with the heels firmly down.'],
      ['Letting the knees fall in or out', 'The hips twist and the glutes lose their tension.', 'Keep your knees in line with your toes.'],
      ['Rushing the reps', 'Speed hides a weak squeeze and the glutes do less.', 'Pause at the top and lower slowly.']
    ],
    stop: ['Pain in the lower back or a hamstring cramp that will not ease with your feet closer.'],
    by: {
      vest: { get: ['Put the vest on snugly and lie down on a mat.'], put: ['Sit up carefully and take the vest off before you stand.'] }
    }
  });

  G.family('glutekick', {
    label: 'Glute kickback', kind: 'Isolation: one leg pushes back', motion: 'glutekick',
    idea: 'A kickback pushes one leg back and up by squeezing your glute. It is a simple way to target the glutes with a small load and a lot of control.',
    feel: 'You should feel the glute of the working leg tighten. If you feel your lower back instead, you are arching to get the leg higher; do a smaller range.',
    steps: [
      'Set up for your version: on your hands and knees, or standing and leaning forward a little with a hand on the machine or the cable frame.',
      'Keep your back flat and your hips square, so that your belt buckle points at the floor, not to the side.',
      'Press the heel of the working leg back and up (the knee can stay bent or be straight, depending on the exercise) until your thigh is in line with your body.',
      'Squeeze your glute for a second at the top. Do not arch your lower back to get the leg higher.',
      'Return slowly and repeat, then switch legs.'
    ],
    breathe: 'Breathe out as you kick back and breathe in as you return.',
    load: 'Start with a very light weight or no weight. A good weight lets you do slow reps per leg with a squeeze at the top and a still back.',
    i: {
      set: ['Back flat, hips level, core braced; the supporting leg is stable and slightly bent.', 'Hold on to something solid so that you do not need to lean to balance.'],
      steps: [
        'Keep your pelvis level and your ribs down before each rep.',
        'Drive the heel back and up with a smooth push and stop when the thigh lines up with your torso.',
        'Hold the squeeze at the top for a moment.',
        'Return slowly without letting the weight touch down or the stack slam.'
      ],
      cues: ['Hips level', 'Ribs down', 'Squeeze at the top', 'Do not arch', 'Slow return']
    },
    a: {
      pos: 'Keep the pelvis level and the ribs stacked over it, with a neutral spine. A slight forward lean at the hip makes the glute reach full extension without lumbar movement. The supporting side stays still.',
      path: 'The working thigh travels from a hip bend of about 45 degrees to a position in line with the torso; beyond that the lower back extends and the glute stops doing the work. A bent-knee kick makes the glute work with less hamstring input; a straight knee involves the hamstring more.',
      brace: 'Exhale as you kick, hold the ribs down and keep the trunk quiet. If your pelvis rotates, reduce the load or the range.',
      tempo: 'Kick up in 1 to 2 seconds, pause for a count, and lower in 2 to 3 seconds. Keep constant tension: do not rest between reps.',
      notes: ['The glutes respond well to higher reps with a strong squeeze at the top.', 'Resistance from a cable or a band is hardest at the end of the range, where the glute is fully shortened, which is useful for building control there.'],
      prog: 'Add load in small steps or slow the rep down before you add weight. Keep the range identical on both legs.'
    },
    mist: [
      ['Arching the lower back to kick higher', 'The lower back does the finishing work and can be irritated.', 'Keep your ribs down and shorten the range.'],
      ['Swinging the leg with momentum', 'You lose tension on the glute and risk a pull.', 'Kick up slowly and pause at the top.'],
      ['Rotating the hips open', 'The kick turns into a sideways move and works the wrong muscle.', 'Keep your belt buckle pointing at the floor.'],
      ['Leaning on the machine or cable stack', 'It gives you extra stability, but you can lose the pattern.', 'Hold lightly and stand or kneel tall.']
    ],
    stop: ['Pain in the lower back or the front of the hip.'],
    by: {
      cable: {
        get: ['Clip the ankle strap on to the low pulley and fasten it around your ankle above the bone. Face the machine and hold on to the frame, leaning forward slightly.', 'Step back until the cable is tight with your foot slightly forward of the supporting leg.'],
        put: ['Let the stack come to rest gently, unclip the ankle strap and put it back.']
      },
      mch: {
        get: ['Adjust the machine so the pad is under the back of your working foot or the pad rests against the back of your thigh, and hold the grips. Set a light weight.'],
        put: ['Let the weight settle gently before you step out.']
      },
      band: {
        get: ['Loop the band around both feet (or anchor it to a low post and put your ankle in the loop). Check that the band is secure before you begin.'],
        put: ['Let the band go back slowly. Do not release it suddenly.']
      },
      ankle: {
        get: ['Strap the ankle weight on above the ankle bone and set up on your hands and knees on a mat.']
      },
      bw: {
        get: ['Kneel on a mat on your hands and knees, with your shoulders stacked over your hands and your hips over your knees.']
      }
    }
  });

  G.family('hipabd', {
    label: 'Hip abduction', kind: 'Isolation: legs push apart', motion: 'hipabd',
    idea: 'Hip abduction moves your leg out to the side against resistance. It trains the muscles on the outside of your hips and glutes that keep your pelvis steady when you walk, run and squat.',
    feel: 'You should feel it in the sides of your hips and glutes. If your lower back feels it, sit tall and use less weight.',
    steps: [
      'Adjust the machine so that the pads are outside your knees and set a light weight. Sit with your back against the pad and your feet on the plates.',
      'Hold the handles and sit tall with your chest up.',
      'Push your knees out against the pads in a smooth, steady move until your legs are comfortably apart.',
      'Pause for a second and squeeze the outsides of your hips.',
      'Bring your knees back together slowly; do not let the weights bang.'
    ],
    breathe: 'Breathe out as you push your legs apart and breathe in as you return.',
    load: 'Start light and learn the feel. Pick a weight that lets you do smooth reps with no rocking.',
    i: {
      set: ['Back against the pad, feet on the plates, knees against the pads at the start.', 'Lean forward slightly for more glute work or sit upright to bias the outer hip.'],
      steps: [
        'Push your knees out against the pads in one smooth move.',
        'Hold the end position briefly without arching your lower back.',
        'Return slowly under control and stop just before the plates touch.'
      ],
      cues: ['Sit tall', 'Smooth, no bouncing', 'Squeeze the outer hips', 'Control the return']
    },
    a: {
      pos: 'A slight forward lean of the torso moves the work toward the gluteus maximus; an upright torso biases the gluteus medius. Keep the pelvis still against the seat.',
      path: 'Open the legs to a comfortable end range without the pelvis lifting or the back arching. Return to just short of touching the stack.',
      brace: 'Brace lightly and keep the ribs down; exhale as you push out.',
      tempo: 'A 1 to 2 second push, a 1 second hold and a 2 to 3 second return. Higher reps work well.',
      notes: ['Hold the handles lightly; do not use them to pull yourself into the seat.', 'Keep both legs moving at the same speed.'],
      prog: 'Add weight in small steps and slow the return before you add weight.'
    },
    mist: [
      ['Rocking the torso to move the weight', 'Momentum takes the tension off your hips.', 'Hold the handles and keep your back against the pad; use a lighter weight.'],
      ['Letting the plates slam together', 'You lose the controlled lowering and risk jarring your hips.', 'Return slowly and stop just before the plates touch.'],
      ['Using too much weight for a tiny range', 'The muscles do less work than a full range with less weight.', 'Use a weight you can move through a full range.']
    ],
    stop: ['A pinching feeling in the front of the hip or a sharp pain in the hip joint.'],
    by: {}
  });

  G.family('legcurl', {
    label: 'Leg curl', kind: 'Isolation: the knee bends', motion: 'legcurl',
    idea: 'A leg curl bends your knee to pull your heel toward your butt against resistance. It trains the hamstrings (the back of your thigh), which protect your knees and help you run, jump and lift.',
    feel: 'You should feel the backs of your thighs working. A hamstring cramp is common at first; use less weight and a smaller range.',
    steps: [
      'Adjust the machine (or set up the weights) so that your knee lines up with the machine pivot and the pad rests against the back of your lower leg, just above your heel.',
      'Hold the handles and keep your hips pressed against the pad (or the seat). Set your legs in the straight start position.',
      'Bend your knees and curl your heels toward your butt in a smooth move until you reach the end of the range.',
      'Squeeze for a second at the end. Do not lift your hips to get more range.',
      'Lower slowly, taking about twice as long as the curl, until your legs are almost straight again.'
    ],
    breathe: 'Breathe out as you curl and breathe in as you lower.',
    load: 'Start light. A good weight lets you do slow reps with the hips staying still, and it lets you control the lowering.',
    i: {
      set: ['Knee in line with the machine pivot, the pad just above the heel, the hips pinned.', 'Toes pointed up (or toward you) to keep the hamstrings, not the calves, doing the work.'],
      steps: [
        'Curl the heels toward your butt with a smooth pull.',
        'Pause when the hamstrings are fully shortened, without lifting the hips.',
        'Lower for about 2 to 3 seconds and stop just before the knees fully lock.'
      ],
      cues: ['Hips down', 'Smooth curl', 'Squeeze at the end', 'Slow lowering', 'Knees in line with the pivot']
    },
    a: {
      pos: 'Align the knee axis with the machine pivot. In the seated version, the back angle changes the hip position: a seat that leans back or a lying version differ in how stretched the hamstrings are at the start. Keep the hips down or the pelvis still.',
      path: 'Curl through the full range from near straight to at least 90 degrees; the hardest position is usually near the end, so pause there. Return slowly to a nearly straight leg to get the stretch under load.',
      brace: 'Exhale as you curl; hold the handles and keep the trunk quiet.',
      tempo: 'A 1 to 2 second curl, a 1 second squeeze and a 2 to 3 second lowering. Moderate to higher reps work well.',
      notes: ['The lowering is a strong stimulus for the hamstring, so do not drop the weight.', 'Pointing the toes slightly away tends to shift more work to the calf, and pulling the toes up keeps it on the hamstring.'],
      prog: 'Add weight in small steps and slow the lowering before you add weight.'
    },
    mist: [
      ['Lifting the hips off the pad', 'The lower back arches and the hamstrings do less.', 'Press your hips into the pad and use less weight.'],
      ['Swinging or jerking the weight', 'Momentum hides weak reps and can strain the hamstring.', 'Use a weight you can curl smoothly.'],
      ['Dropping the weight on the way down', 'You lose the strongest part of the exercise.', 'Take about twice as long to lower as to lift.'],
      ['Cutting the range short', 'The muscle does not work through its full length.', 'Curl until the muscle is fully shortened and lower until the legs are almost straight.']
    ],
    stop: ['A sharp pain or a pulling feeling at the back of the thigh or behind the knee.'],
    by: {
      mch: {
        get: ['Adjust the pad and seat so the pad sits just above your heels and your knees line up with the machine pivot. Set a light weight.'],
        put: ['Let the weight rest gently on the stack before you get out.']
      },
      ankle: {
        get: ['Strap the ankle weight on above the ankle bone. Stand next to a wall or a sturdy chair and hold it for balance.']
      },
      band: {
        get: ['Anchor the band low and loop it around your ankle (or lie on your front with the band anchored at your feet). Check that the anchor is secure.'],
        put: ['Let the band go back slowly.']
      }
    }
  });

  G.family('slidecurl', {
    label: 'Sliding leg curl', kind: 'Compound: hips up, knees bend', motion: 'slidecurl',
    idea: 'A sliding leg curl is a hamstring exercise you do on the floor. You lie on your back with your heels on a towel or sliders, lift your hips and pull your heels toward you. It needs no machine.',
    feel: 'The backs of your thighs and your glutes should work. If your lower back takes over, keep your hips higher and use a smaller range.',
    steps: [
      'Lie on your back on a smooth floor with your heels on a towel, a paper plate or sliders, and your knees bent.',
      'Press down through your heels and raise your hips until your shoulders, hips and knees line up.',
      'Keep your hips high and slowly slide your heels away from you until your legs are almost straight.',
      'Pull your heels back toward your butt, keeping your hips up the whole time.',
      'After your set, lower your hips to the floor.'
    ],
    breathe: 'Breathe in as your legs slide out and breathe out as you pull them in.',
    load: 'Start with slow reps. If it is too hard, slide out only halfway. To make it harder, do one leg at a time.',
    i: {
      set: ['Heels on sliders or a towel on a smooth floor, knees bent, arms by your sides or crossed on your chest.'],
      steps: [
        'Bridge up with the glutes and keep the hips high.',
        'Slide the heels out slowly until the legs are nearly straight, with the pelvis level.',
        'Pull the heels back using the hamstrings, not by pushing the hips down.'
      ],
      cues: ['Hips high', 'Slow slide out', 'Heels pull back', 'Ribs down']
    },
    a: {
      pos: 'Keep the pelvis level and the glutes active so the hips stay in the bridge position. Place the heels so that the shins are vertical at the start.',
      path: 'Slide out through as much range as you can control with the hips staying up and the pelvis level; the return should lead with the heels and not with the hips.',
      brace: 'Brace the trunk, keep the ribs down and do not let the lower back arch.',
      tempo: 'Slide out over 3 to 4 seconds, then pull back in over 1 to 2 seconds. Stop sets a rep or two short of failure.',
      notes: ['Hold the bridge between reps: if your hips touch down, the set is over.', 'A single-leg version is much harder; do the slow slide out and reset on the floor.'],
      prog: 'Progress to a longer slide, a slower slide, or one leg, in that order.'
    },
    mist: [
      ['Letting the hips sag', 'The hamstrings stop working as hard and the lower back arches.', 'Keep the glutes squeezed and the hips high; use a shorter slide.'],
      ['Sliding too fast', 'The hamstrings do little and you can lose control.', 'Slide out slowly over 3 to 4 seconds.'],
      ['Doing it on a surface that grips', 'The heels stick and jerk.', 'Use sliders or a towel on a smooth floor, or a hard surface with socks.']
    ],
    stop: ['A hamstring pull or a sharp pain behind the knee.'],
    by: {}
  });

  G.family('legext', {
    label: 'Leg extension', kind: 'Isolation: the knee straightens', motion: 'legext',
    idea: 'A leg extension straightens your knee against resistance. It trains the front of your thigh (quads) on its own, so it is a good finisher after squats or leg presses.',
    feel: 'You should feel the fronts of your thighs burn. Sharp pain at the kneecap means stop.',
    steps: [
      'Adjust the seat and pad so that your knees line up with the pivot of the machine and the pad rests on your lower shins just above your feet.',
      'Sit with your back against the pad and hold the handles. Set a light weight.',
      'Straighten your legs in a smooth move until your knees are almost straight.',
      'Squeeze your thighs for a second at the top.',
      'Lower slowly until your knees are bent about 90 degrees.'
    ],
    breathe: 'Breathe out as you straighten your legs and breathe in as you lower them.',
    load: 'Start with a light weight. A good weight lets you do smooth reps without swinging.',
    i: {
      set: ['Knees in line with the pivot, the pad above the ankle, the back against the pad with the hips pinned.', 'Hold the handles and stay tall.'],
      steps: [
        'Extend the knees smoothly with the thigh muscles.',
        'Squeeze at the top without slamming the knees into lockout.',
        'Lower slowly over 2 to 3 seconds.'
      ],
      cues: ['Smooth lift', 'Squeeze at the top', 'Slow lowering', 'Hips in the seat']
    },
    a: {
      pos: 'Align the knee axis with the pivot and keep the hips down. Leaning back slightly lengthens the rectus femoris at the start and makes the exercise harder.',
      path: 'Move through the full range, ending just short of hard lockout to keep tension on the muscle. The last 20 to 30 degrees is the hardest part of the rep, so a pause there is productive.',
      brace: 'Hold the handles and keep the pelvis still; exhale as you extend.',
      tempo: 'Lift for 1 to 2 seconds, hold for a count, and lower for 2 to 3 seconds. Moderate to higher reps work well.',
      notes: ['If the front of the knee feels irritated, try a smaller range at the bottom (stop at about 80 degrees) and a lighter weight.', 'Single-leg sets let you spot and fix a strength gap.'],
      prog: 'Add weight in small steps and keep the range and tempo the same.'
    },
    mist: [
      ['Swinging the weight up with momentum', 'The quads do less work and the knee takes a jolt.', 'Use a lighter weight and lift smoothly.'],
      ['Snapping the knee into lockout', 'The joint takes the load instead of the muscle.', 'Stop just short of straight.'],
      ['Lifting the hips off the seat', 'It changes the muscle you work and strains the lower back.', 'Hold the handles and keep your back against the pad.']
    ],
    stop: ['Sharp pain at the kneecap or inside the knee.', 'A clicking knee that also hurts.'],
    by: {
      mch: {
        get: ['Adjust the back pad so the back of your knees touches the edge of the seat, and set the shin pad above your feet. Set a light weight.'],
        put: ['Let the weight settle gently before you get out.']
      },
      ankle: {
        get: ['Strap the ankle weight on and sit on a sturdy chair or bench with your back supported.'],
        put: ['Take the weights off and set them down.']
      }
    }
  });

  G.family('wallsit', {
    label: 'Wall sit', kind: 'Isometric: you hold still', motion: 'wallsit', unit: 'hold', loadH: 'How long',
    idea: 'A wall sit is a squat you hold still with your back against a wall. It trains the front of your thighs and your glutes and builds endurance in your legs.',
    feel: 'Your thighs will burn and may shake; that is normal. Pain in the knees is not.',
    steps: [
      'Stand with your back against a wall and your feet about shoulder-width apart, a step or two in front of the wall.',
      'Slide down the wall until your thighs are about level with the floor and your knees are bent about 90 degrees, directly above your ankles.',
      'Keep your whole back flat on the wall and your feet flat on the floor. Rest your hands on your hips or cross them on your chest, not on your thighs.',
      'Hold the position for the time on your plan and keep breathing.',
      'To finish, press through your feet and slide up the wall.'
    ],
    breathe: 'Breathe slowly and steadily; do not hold your breath.',
    load: 'Start with a short hold and add a little time at a time. If a 90 degree squat is too hard, do it higher up.',
    i: {
      set: ['Back flat on the wall, feet shoulder-width apart, knees above the ankles at about 90 degrees.'],
      steps: [
        'Slide down until the thighs are about level.',
        'Push your knees out slightly so they track over your toes and keep your weight through the whole foot.',
        'Hold and breathe slowly; end the set when your position starts to rise.'
      ],
      cues: ['Back flat', 'Knees over ankles', 'Hands off thighs', 'Breathe']
    },
    a: {
      pos: 'Choose a depth that you can hold with a flat back and flat feet; shallower holds are easier and deeper holds work the quads harder. Knees stay above the ankles.',
      path: 'Nothing should move: keep the pelvis and ribs still, and do not let the hips creep up the wall.',
      brace: 'Breathe steadily and keep tension in the glutes and thighs.',
      tempo: 'Holds of 30 to 90 seconds are typical; to progress, go lower, add a weight in the lap or hold one leg out.',
      notes: ['Isometric holds at long muscle lengths can build strength specific to that angle.'],
      prog: 'Progress by going deeper, holding longer, adding load or moving to one leg.'
    },
    mist: [
      ['Resting your hands on your thighs', 'They take part of the load off your legs.', 'Put them on your hips or cross them on your chest.'],
      ['Knees going past your toes', 'More strain on the knees.', 'Walk your feet farther from the wall.'],
      ['Holding your breath', 'It tires you faster.', 'Breathe slowly the whole time.']
    ],
    stop: ['Pain in the knee or the front of the hip.'],
    by: {}
  });

  G.family('calf', {
    label: 'Calf raise', kind: 'Isolation: rise onto your toes', motion: 'calf',
    idea: 'A calf raise lifts your heels up so you stand on the balls of your feet and then lowers them back down. It trains the calf muscles, which push you off the ground when you walk, run and jump.',
    feel: 'You should feel your calves tighten at the top and stretch at the bottom. A cramp at the end of a set is normal.',
    steps: [
      'Stand with the balls of your feet on the edge of a step or a platform and your heels free (or stand flat on the floor for an easier version). Hold something steady for balance.',
      'Lower your heels as far as you can, until you feel a good stretch in your calves.',
      'Push through the balls of your feet and lift your heels as high as you can, as if rising onto your toes.',
      'Pause at the top for a second and squeeze your calves.',
      'Lower your heels slowly all the way back down. Do not bounce.'
    ],
    breathe: 'Breathe out as you rise and breathe in as you lower.',
    load: 'Start with your body weight and steady reps. Calves are used to carrying you all day, so they respond to higher reps or heavier weights; add weight when the reps feel easy.',
    i: {
      set: ['Balls of the feet on the platform, feet hip-width apart and pointing straight ahead (or slightly out).', 'Knees straight (standing) or bent about 90 degrees (seated); stay tall.'],
      steps: [
        'Lower into a full stretch at the bottom and pause for a second.',
        'Rise as high as you can on the balls of your feet, without rolling the ankles outward.',
        'Squeeze for a second at the top.',
        'Lower for 2 to 3 seconds.'
      ],
      cues: ['Full stretch at the bottom', 'Straight up, no rolling', 'Squeeze at the top', 'No bouncing']
    },
    a: {
      pos: 'Press mostly through the base of the big toe. A standing version (knee straight) trains the larger gastrocnemius; a seated version (knee bent) puts more of the load on the soleus beneath it.',
      path: 'Use the full range: a deep stretch at the bottom and the highest point you can reach at the top. Pausing at the bottom removes the elastic bounce and makes the calf do the work.',
      brace: 'Keep the knees fixed, the trunk tall and the ankles straight over the feet.',
      tempo: 'A 1 second lift, a 1 to 2 second squeeze and a 2 to 3 second lowering with a pause at the bottom. A wide range of reps works.',
      notes: ['The calf has a high endurance and responds to frequent training; 2 to 4 sessions a week is common.', 'The tendon needs time to adapt, so increase the load gradually.'],
      prog: 'Add weight in small steps, slow the tempo, or move to a single-leg version before you add more weight.'
    },
    mist: [
      ['Bouncing at the bottom', 'The tendon does the work instead of the calf.', 'Pause for a second at the bottom of every rep.'],
      ['Cutting the range short', 'You miss the stretch and the full squeeze.', 'Lower until you feel a stretch and rise as high as you can.'],
      ['Bending the knees to heave the weight up', 'Your thighs and hips take over.', 'Keep your knees fixed and use a lighter weight.'],
      ['Rolling the ankles outward or inward', 'It loads the outer or inner foot and strains the ankle.', 'Keep the weight over the base of your big toe.']
    ],
    stop: ['Sharp pain in the Achilles tendon or the arch of the foot.', 'A sudden pop or a tearing feeling in the calf.'],
    by: {
      mch: { get: ['Adjust the machine so the pads rest on your shoulders (or the pad sits on your knees if it is a seated machine) with the balls of your feet on the platform. Set a light weight.'], put: ['Return the weight gently to the stack before you step off.'] },
      db: { get: ['Hold a dumbbell in each hand at your sides (or one dumbbell on your knees for the seated version) and stand on a step edge for a bigger range.'] },
      kb: { get: ['Hold the kettlebell in one hand at your side or a kettlebell in each hand. Stand on a step edge or flat on the floor.'] },
      bb: { get: ['Rest the bar across your upper back as you would for a squat, with a rack set up so that you can step away from the hooks, and stand with the balls of your feet on a small step.'] },
      smith: { get: ['Set the bar of the Smith machine so it rests on your shoulders with your feet slightly in front of the bar. Hook the bar on the safeties when you finish.'] },
      band: { get: ['Sit or stand on the middle of the band and hold the ends so the band is under light tension. Check it for cracks.'] }
    }
  });

  G.family('pullthru', {
    label: 'Cable pull-through', kind: 'Compound: hips hinge', motion: 'hinge',
    idea: 'A cable pull-through is a hip hinge with the cable pulling you from behind. You stand facing away from the machine and push your hips back and then forward again, which trains the glutes and hamstrings with a safe load on your back.',
    feel: 'You should feel a stretch in the backs of your thighs and a squeeze in your glutes. If your lower back works hardest, use less weight and keep your back flat.',
    steps: [
      'Set the cable to its lowest position with a rope attachment. Face away from the machine, straddle the cable and hold the rope between your legs with both hands.',
      'Walk forward a few steps so that there is tension in the cable. Stand with your feet a bit wider than your hips and your knees slightly bent.',
      'Push your hips back and let the rope travel back between your legs. Keep your back flat and your arms straight.',
      'When you feel a stretch in the backs of your thighs, squeeze your glutes and push your hips forward to stand tall.',
      'Do not let your arms pull; they are ropes holding the weight.'
    ],
    breathe: 'Breathe in as you push your hips back and breathe out as you stand.',
    load: 'Start light and make sure your back stays flat. A good weight lets you do smooth reps with a hard glute squeeze at the top.',
    i: {
      set: ['Rope between the legs, step forward until the cable has tension, feet a little wider than hips.', 'Flat back, soft knees, arms straight.'],
      steps: [
        'Send the hips straight back and let the rope pass between the legs.',
        'Stop when the hamstrings are stretched and the back is still flat.',
        'Drive the hips forward and squeeze the glutes without leaning back.'
      ],
      cues: ['Hips back', 'Flat back', 'Arms are ropes', 'Squeeze at the top']
    },
    a: {
      pos: 'Walk far enough forward that the weight stack stays lifted through the full range. The knee bend is fixed and slight; the movement comes from the hips.',
      path: 'The hips travel back and forward along a horizontal line, while the torso tilts. Keep the rope close to the body and the spine neutral. The cable keeps tension at the top, which is the big difference from a free-weight hinge.',
      brace: 'Brace before the hinge, hold the lats slightly engaged and exhale at the top.',
      tempo: 'A 2 to 3 second hinge back, a pause at the stretch and a quick, smooth drive forward. Moderate to higher reps work well.',
      notes: ['The cable holds tension at the top of the rep, which is where free weights offer the least.', 'It is a good teacher of the hinge pattern before you move to deadlifts.'],
      prog: 'Increase load slowly and keep the same depth and flat back.'
    },
    mist: [
      ['Squatting instead of hinging', 'The hamstrings lose their stretch.', 'Keep your knees almost still and move the hips back.'],
      ['Pulling with the arms', 'The arms take the work from the hips.', 'Keep your arms straight and think of them as ropes.'],
      ['Leaning back at the top', 'The lower back takes strain.', 'Finish standing tall with your glutes squeezed.']
    ],
    stop: ['Pain in the lower back or the back of the thigh.'],
    by: {
      cable: {
        get: ['Clip a rope attachment to the low pulley. Face away from the machine, straddle the cable and hold the rope with both hands between your legs.'],
        put: ['Step back toward the machine and let the weight rest on the stack gently. Put the rope back.']
      }
    }
  });

  G.family('swing', {
    label: 'Kettlebell swing', kind: 'Power: the hips snap forward', motion: 'swing',
    idea: 'A kettlebell swing hikes the bell back between your legs and then snaps your hips forward so that the bell floats up to chest height. The power comes from your glutes and hamstrings, not your arms. It builds strong hips and a strong heartbeat.',
    feel: 'You should feel your glutes and hamstrings snapping you upright. If your lower back or your arms do the work, use a lighter bell and focus on the hip snap.',
    steps: [
      'Stand with your feet a little wider than your hips and the kettlebell on the floor about an arm-length in front of you. Hinge, take the handle with both hands and keep your back flat.',
      'Hike the bell back between your thighs, high up near your groin, like a football snap. Your shins stay almost vertical and your arms are straight.',
      'Snap your hips forward and stand up tall, squeezing your glutes hard. The bell swings forward and up to about chest height.',
      'At the top your arms are only guiding the bell. Let the bell fall back down and hinge your hips back as it comes between your legs.',
      'Repeat for the reps on your plan. At the end, let the bell swing back once and set it down on the floor behind your feet.'
    ],
    breathe: 'Breathe out sharply as you snap your hips forward and breathe in as the bell falls.',
    load: 'Start with a light kettlebell and learn the hinge. Do sets of crisp reps; stop when your form slips. Move to a heavier bell only when the light one feels easy.',
    i: {
      set: ['Feet slightly wider than the hips, the bell about an arm-length in front of you, a flat back.', 'Pull your shoulders down, brace your trunk and take the slack out of your arms before the first hike.'],
      steps: [
        'Hike the bell back between the thighs, high; hips go back, shins stay close to vertical.',
        'Snap the hips forward with a hard glute squeeze and a tall standing finish.',
        'The bell floats to about chest height; your arms stay straight and loose.',
        'Let it fall and hinge the hips back as it passes the thighs; keep your back flat.'
      ],
      cues: ['Hike it', 'Snap the hips', 'Arms are ropes', 'Tall at the top', 'Flat back']
    },
    a: {
      pos: 'Stance a little wider than the hips with the toes slightly out. Start from a hinge position with the lats engaged and the bell hiked back so that the forearms touch the inner thighs.',
      path: 'The swing is a hinge, not a squat: knees bend only a little and the hips travel back and forward along a horizontal line. The bell reaches a height set by the hip snap (not the arms), at the point where it is weightless for a moment. Do not let the ribs flare or the lower back overextend at the top.',
      brace: 'Brace for each rep with a short, sharp exhale at the top (a "sh" sound), and a short inhale at the bottom. The trunk is firm at the top like a plank.',
      tempo: 'Fast and rhythmic: the hip snap is quick and the lowering is passive. Use higher-rep sets or short timed intervals, and stop when the hike gets sloppy.',
      notes: ['Keep the bell high on the thighs during the hike; a low, long hike turns into a squat and drags the back.', 'The two-handed swing is the basic version; a one-handed swing adds rotation control.'],
      prog: 'Progress by load (a heavier bell), by reps (longer sets) and by switching to one hand, rather than by lifting the bell higher.'
    },
    mist: [
      ['Squatting the swing', 'Bending the knees a lot turns it into a squat and takes the snap out of the hips.', 'Keep the shins near vertical and push the hips back.'],
      ['Lifting the bell with the arms', 'The shoulders and the lower back take the load.', 'Keep your arms straight and let the hip snap float the bell.'],
      ['Leaning back at the top', 'It strains the lower back.', 'Finish tall with the glutes squeezed and the ribs down.'],
      ['Rounding the back on the hike', 'The spine bends under the bell as it comes back between your legs.', 'Hinge with the chest up and keep the back flat.'],
      ['Hiking the bell low', 'It pulls your back into rounding.', 'Hike it high on the thighs, close to your groin.']
    ],
    stop: ['Pain in the lower back, or a pull in the hamstring.', 'Loss of grip: let the bell go to the floor away from your feet rather than catching it.'],
    by: {
      kb: {
        get: ['Check there is nothing in the swing path. Stand with the kettlebell in front of you on the floor, hinge and take the handle with both hands.'],
        put: ['On the last rep, let the bell swing back once and set it down on the floor behind your feet.']
      }
    }
  });

  G.family('sidelunge', {
    label: 'Side lunge', kind: 'Compound: one leg at a time, sideways', motion: 'lunge',
    idea: 'A side lunge steps out to the side and sits back into one hip while the other leg stays straight. It trains the glutes, inner thighs and quads in a direction that most exercises miss.',
    feel: 'You should feel the bent leg working and a stretch in the inner thigh of the straight leg. If your knee hurts, take a smaller step.',
    steps: [
      'Stand tall with your feet together or hip-width apart, with any weight held the way the setup above describes.',
      'Take a big step out to one side. Keep both feet pointing forward, with the toes of the stepping foot turned out only a little.',
      'Bend the knee of the stepping leg and push your hips back and down, as if sitting on a low chair that is off to the side. The other leg stays straight.',
      'Go down as far as you can with your chest up and the whole foot of the bent leg on the floor.',
      'Push through the bent leg to return to the start, then repeat on the other side.'
    ],
    breathe: 'Breathe in as you lower and breathe out as you push back.',
    load: 'Start with body weight. Add a light weight held at your chest when clean reps on each side feel easy.',
    i: {
      set: ['Feet hip-width apart, toes pointing forward, chest tall.'],
      steps: [
        'Step wide and sit back into the hip of the stepping leg; the other leg stays straight.',
        'Keep the knee tracking in line with the toes and the whole foot on the floor.',
        'Push through the bent leg to return.'
      ],
      cues: ['Sit back into the hip', 'Straight leg stays straight', 'Knee over toes', 'Chest tall']
    },
    a: {
      pos: 'A wider step shifts work to the hip and inner thigh; a shorter step and more knee bend bias the quads. Both feet point forward; the heel of the bent leg stays down.',
      path: 'The hips travel back and down over the stepping foot, and the torso leans forward only as far as needed to balance. Return along the same path.',
      brace: 'Brace lightly and keep the chest up; breathe out as you push back.',
      tempo: 'Lower for 2 to 3 seconds, no bounce, and push back smoothly. Stop a rep or two before your balance breaks down.',
      notes: ['A heel raise under the stepping foot can help if your ankle is tight.', 'Hold a weight at the chest as a counterweight.'],
      prog: 'Progress from body weight to a held weight, then to slower reps.'
    },
    mist: [
      ['Letting the bent knee fall inward', 'The knee twists.', 'Push the knee out in line with your toes.'],
      ['Stepping too short and leaning forward', 'It becomes a bend at the waist.', 'Take a wider step and keep your chest tall.'],
      ['Lifting the heel of the bent leg', 'The load moves to the toes and the knee.', 'Keep the whole foot on the floor and step a bit wider.']
    ],
    stop: ['Pain in the groin or the knee.'],
    by: {
      bw: { get: ['Put your hands on your hips or clasp them in front of your chest.'] },
      db: { get: ['Hold one dumbbell at your chest with both hands (like a goblet squat), or hold one in each hand at your sides.'] },
      kb: { get: ['Hold the kettlebell at your chest with both hands.'] }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
