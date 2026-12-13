/* ============================================================================================
   SIC exercise guides - LEG families (v0.8.0): leg press / hack squat, lunges, step-ups, hip hinges, deadlifts.  Own-words instruction.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('legpress', {
    label: 'Leg press', kind: 'Compound: both legs push', motion: 'legpress',
    idea: 'A leg press (or hack squat) lets you push heavy weight with your legs while a pad holds your back. It trains the same big muscles as a squat, with far less need for balance.',
    feel: 'Your thighs and your butt should do the work. If your lower back lifts off the pad or your knees feel pinched, use less weight and a shorter range.',
    steps: [
      'Sit with your back and hips flat against the pad and your feet about shoulder-width apart on the platform, toes turned out slightly.',
      'Press the platform away until your legs are almost straight (not locked) and release the safety handles the way your machine works.',
      'Slowly bend your knees and let the platform come toward you. Keep your whole back and hips on the pad.',
      'Lower until your knees are bent about 90 degrees, or as far as you can go before your hips start to curl up off the pad.',
      'Push through your whole foot until your legs are almost straight again, stopping just before your knees lock.'
    ],
    breathe: 'Breathe in as you lower and breathe out as you press.',
    load: 'Start with a light weight and learn the range. Choose a weight that lets you do smooth reps with your hips on the pad and your knees pointing the same way as your toes. Add weight slowly.',
    i: {
      set: ['Back and hips flat on the pad. Feet shoulder-width: higher on the platform for more glutes and hamstrings, lower for more quads.', 'Hands on the handles, not on your knees.'],
      steps: [
        'Press out to almost straight legs and release the safeties.',
        'Lower under control with your knees tracking in line with your toes.',
        'Stop before your pelvis tucks under and your hips peel off the pad.',
        'Press through your whole foot to just short of lockout.'
      ],
      cues: ['Hips glued to the pad', 'Knees over toes', 'Control the way down', 'Do not lock out', 'Whole foot pressing']
    },
    a: {
      pos: 'Foot placement sets the emphasis: lower and closer on the platform loads the quads and the knee more, higher and wider loads the glutes and hamstrings and needs more hip bend. Keep the whole sole on the platform so the pressure stays mid-foot to heel.',
      path: 'The sled moves on a fixed track, so your depth is set by the moment your pelvis starts to lift or tuck, and that point is your safe range. Keep your knees tracking in line with your toes and your lower back flat on the pad all the way down and up.',
      brace: 'Breathe in and tighten your trunk before each rep, so the pad holds your spine and your pelvis does not roll.',
      tempo: 'Lower in 2 to 3 seconds, with no bounce at the bottom, and press smoothly. End sets a rep or two short of failure; a rep in which the hips lift ends the set.',
      notes: [
        'A leg press tolerates higher reps well, because balance and spine loading are low.',
        'Do not slam the knees to lockout under a heavy load: keep a soft bend so the tension stays in the muscles and not in the joint.'
      ],
      prog: 'Add the smallest plates you have and keep the range identical. Rotate the foot position across weeks to change the emphasis, and never chase depth past the point where the pelvis lifts.'
    },
    mist: [
      ['Letting the hips lift off the pad', 'The lower back rounds under heavy load.', 'Stop higher up, and keep your back and hips against the pad the whole time.'],
      ['Locking the knees hard at the top', 'The load lands on the joint instead of the muscles.', 'Stop just short of straight and keep a soft bend.'],
      ['Bouncing out of the bottom', 'The bounce throws the weight and the knees take the shock.', 'Lower under control and press from a still position.'],
      ['Knees falling inward', 'The knee joint twists under load.', 'Push your knees out in line with your toes and use less weight.'],
      ['Pushing on your knees with your hands', 'It turns your upper body into part of the lift and hides how heavy the weight really is.', 'Hold the handles and let your legs do the work.'],
      ['Piling on weight for tiny reps', 'Quarter reps skip most of the muscle and stress the joints.', 'Use a weight you can move through a full controlled range.']
    ],
    stop: ['Sharp pain in the knee, or a feeling that it catches or gives way.', 'Pain in the lower back or the hip crease.'],
    by: {
      mch: {
        get: ['Adjust the seat and back pad so your hips sit at the back of the seat and your knees are comfortably bent at the start.', 'Load the machine with a light weight to begin, make sure the plates or the pin are secure, and know where the safety stops and handles are.'],
        put: ['Press to the top, flip the safety handles back to their locked position, and only then let go and get out of the seat.']
      }
    }
  });

  G.family('lunge', {
    label: 'Lunge and split squat', kind: 'Compound: one leg at a time', motion: 'lunge',
    idea: 'A lunge trains one leg at a time. You stand in a split stance (or step into one), bend both knees so your back knee goes toward the floor, and push back up. It builds strong legs and glutes and trains balance and each side separately.',
    feel: 'The front thigh and glute should work hardest. If the front knee hurts, take a longer step or shorten the depth.',
    steps: [
      'Stand tall with your feet hip-width apart, with any weight held the way the setup above describes.',
      'Take a big step so one foot is forward and one is back, about two foot-lengths apart, still hip-width apart side to side (like train tracks, not a tightrope).',
      'Bend both knees and lower straight down until your back knee is just above the floor. Keep your chest up and your front knee over the middle of your foot.',
      'Push through your whole front foot to stand back up.',
      'Do all the reps on one leg, then switch, or alternate legs if the exercise says so.'
    ],
    breathe: 'Breathe in as you lower and breathe out as you stand up.',
    load: 'Start with no weight until your balance is good. Then add light weights. Aim for controlled reps per leg, and add weight slowly.',
    i: {
      set: ['Feet hip-width apart side to side (train tracks), not in a line like a tightrope, so you stay balanced.', 'Front shin close to vertical at the bottom, hips level and chest tall.'],
      steps: [
        'Take a step long enough that your front shin stays close to vertical at the bottom.',
        'Lower straight down: your hips travel down, not forward.',
        'Keep the front foot rooted (heel and big toe down) and the front knee tracking in line with the toes.',
        'Push through the front foot to return, and keep the torso still on the way up.'
      ],
      cues: ['Train tracks, not a tightrope', 'Straight down', 'Front foot rooted', 'Chest tall', 'Control the bottom']
    },
    a: {
      pos: 'Stance length decides the target: a longer step moves the work to the glutes and hamstrings, a shorter step with an upright torso favors the quads. Keep the pelvis square, the front foot flat (tripod) and the front knee tracking in line with the second toe.',
      path: 'Lower the hips on a vertical line with the front shin near vertical (a little forward travel of the knee is fine and often needed). At the bottom the back knee hovers about a hand-width above the floor and the back heel is lifted. Drive back up the same path without the torso bobbing.',
      brace: 'Hold the ribs down and keep the pelvis level. If the hips twist or one side drops, the load or depth is beyond your current control. Breathe in at the top and out through the drive.',
      tempo: 'Lower for 2 to 3 seconds, no bounce, then a controlled drive. Single-leg work is limited by stability, so stop a rep or two before your balance breaks down.',
      notes: [
        'Start with the weaker side and match its reps on the stronger side.',
        'A weight held on the side opposite the working leg makes the hip stabilisers work harder than the same weight held on the working side.',
        'A longer step and a slight forward lean bias the glutes; a shorter step and an upright torso bias the quads.'
      ],
      prog: 'Progress from supported (a hand on a rail) to unsupported, then add load, then add range with a deficit (front foot on a low step), and finally use the rear-foot-elevated version.'
    },
    mist: [
      ['Taking short tightrope steps', 'You wobble, your knee drifts inward and the exercise becomes a balance test instead of a leg exercise.', 'Make the step longer and keep your feet hip-width apart side to side.'],
      ['Front knee collapsing inward', 'The knee joint twists under your body weight.', 'Push your knee out in line with your toes and reduce the weight.'],
      ['Leaning far forward and bobbing', 'The movement turns into a back-and-hip bend and the legs get less work.', 'Keep your chest tall and lower straight down.'],
      ['Slamming the back knee into the floor', 'It jars the kneecap and lets you rest at the bottom.', 'Stop a hand-width above the floor.'],
      ['Pushing off the back foot', 'Your front leg skips its share of the work.', 'Drive through the whole front foot and think of the back leg as a kickstand.'],
      ['Lifting the front heel', 'The weight shifts to your toes and the knee takes extra load.', 'Keep your whole front foot on the floor and take a slightly longer step.']
    ],
    stop: ['Sharp pain at the front of the knee, or the knee gives way.', 'Pain at the front of the hip.', 'Your balance goes and you cannot control the weight: put it down.'],
    by: {
      bw: { get: ['Put your hands on your hips, or rest one hand on a wall or a rail if you need help with balance.'] },
      db: { get: ['Pick the dumbbells up one at a time and hold them at your sides, palms facing in.'] },
      kb: { get: ['Pick the kettlebell up with a flat back and hold it in front of your chest, or hold one in each hand at your sides.'] },
      band: { get: ['Stand on the middle of the band (or anchor it) and hold the ends at your shoulders or sides so there is light tension from the start.'] },
      bb: {
        get: ['Set the bar in a rack at the height of your upper chest, step under it and rest it across your upper back (on the muscle, never on the bone of your neck), then lift it off and step back.'],
        put: ['Walk the bar forward until it is over the hooks and lower it onto them. Keep the safety arms set just below the lowest point of your lunge.']
      }
    }
  });

  G.family('stepup', {
    label: 'Step-up', kind: 'Compound: one leg at a time', motion: 'stepup',
    idea: 'A step-up has you stand up onto a box or bench with one leg while the other foot comes along for the ride. It builds the thigh and glutes of the leg on the box and is easy on the back and balance.',
    feel: 'The thigh and glute of the leg on the box should work. If you feel yourself shoving off the floor foot, use a lower step.',
    steps: [
      'Stand facing a sturdy box or bench about knee height or lower (lower is easier), with any weight held the way the setup above describes.',
      'Place your whole foot on the box so that your heel is not hanging off the edge.',
      'Press through that foot to stand up tall on the box. Do not push off the floor foot.',
      'Bring your other foot up to touch the box, then slowly lower it back down to the floor with control.',
      'Do all the reps on one leg, then switch.'
    ],
    breathe: 'Breathe out as you stand up and breathe in as you lower.',
    load: 'Start with a low step and no weight. Add weight and height slowly. A good weight lets you do clean, steady steps on each leg.',
    i: {
      set: ['Box height where your thigh is about level with the floor when your foot is on it, or lower.', 'Whole foot on the box with the heel fully supported.'],
      steps: [
        'Plant the foot and press through the heel and mid-foot to stand up.',
        'Keep your hips level and your torso tall as you rise.',
        'Lower the free leg slowly all the way to the floor, taking about 2 seconds.',
        'Barely touch the floor with the lowering foot, so the working leg keeps doing the work.'
      ],
      cues: ['Whole foot on the box', 'Do not push off the floor', 'Hips level', 'Slow down', 'Tall at the top']
    },
    a: {
      pos: 'Choose the height so that the knee of the working leg is bent no more than about 90 degrees at the start. A higher box asks for more hip and glute work; a lower box with more forward lean works the quads. Keep the pelvis level over the box.',
      path: 'The body travels straight up over the foot on the box. The lowering phase (stepping down) is a strong stimulus for the thigh, so control it for 2 to 3 seconds and touch the floor lightly before the next rep.',
      brace: 'Brace lightly, keep the ribs down and avoid hiking the hip of the working side. A load on the side opposite the working leg increases the hip stabiliser demand.',
      tempo: 'Rise in about 1 second and lower in 2 to 3 seconds. Stop sets a rep or two before the free leg starts to help.',
      notes: [
        'Moving between stepping on the box and stepping down to the other side of it (a lateral step-up) shifts the work toward the outer hip.',
        'Use a box that does not slide or tip. Wide, stable boxes are better than a narrow bench.'
      ],
      prog: 'Increase the box height first, then the load, then slow the lowering phase. Keep the pelvis level on every rep.'
    },
    mist: [
      ['Pushing off the floor foot', 'The floor leg does a share of the work and the box leg gets less.', 'Lift the floor foot clear as you stand and use a lower step if necessary.'],
      ['Using a box that is too high', 'The knee bends too far and you lean forward to get up.', 'Lower the box until you can stay tall through the whole step.'],
      ['Letting the knee fall inward', 'It twists the knee under load.', 'Press the knee out in line with your toes.'],
      ['Dropping down from the box', 'You lose the lowering part of the exercise and jar the joints.', 'Lower slowly with the free leg and touch down lightly.'],
      ['Heel hanging off the box', 'It gives you a wobbly base and strains the calf.', 'Place the whole foot on the box.']
    ],
    stop: ['Sharp pain in the knee or the front of the hip.', 'The box moves or you feel unstable: stop and fix the setup first.'],
    by: {
      db: { get: ['Check that the box or bench is solid and cannot slide. Pick the dumbbells up one at a time and hold them at your sides, palms facing in.'] },
      kb: { get: ['Check that the box or bench is solid and cannot slide. Hold the kettlebell in front of your chest, or one in each hand at your sides.'] },
      bb: { get: ['Check that the box or bench is solid and cannot slide. Rest the bar across your upper back, on the muscle and not on the bone of your neck, with a rack or a spotter to help you get it into place.'] },
      bw: { get: ['Check that the box or bench is solid and cannot slide. Put your hands on your hips or hold a rail if you need help with balance.'] }
    }
  });

  G.family('hinge', {
    label: 'Hip hinge', kind: 'Compound: hips bend, back stays flat', motion: 'hinge',
    idea: 'A hip hinge is bending forward by pushing your hips backward, not by rounding your back. Your hamstrings and glutes stretch as you lower and then pull you back up. It is one of the most useful movements for strong legs and a healthy back.',
    feel: 'You should feel a strong stretch behind your thighs and your glutes squeezing as you stand. If you feel it mostly in your lower back, you are rounding or leaning back too far.',
    steps: [
      'Stand with your feet hip-width apart and your knees slightly bent. Hold {w} in front of your thighs with straight arms.',
      'Pull your shoulders back and down, lift your chest and keep a long, flat back.',
      'Push your hips straight back, as if closing a car door with your butt, and let {w} slide down along your thighs and shins. Your knees bend only a little and stay almost still.',
      'Stop when you feel a strong stretch in the backs of your thighs, usually when your hands are around mid-shin, and before your back begins to round.',
      'Squeeze your glutes and push your hips forward to stand up tall. Do not lean back at the top.'
    ],
    breathe: 'Breathe in as you push your hips back, hold your trunk firm, and breathe out as you stand.',
    load: 'Start with a very light weight (or a broomstick) to learn the movement. Use a weight you can lift with a flat back and with a few reps to spare.',
    i: {
      set: ['Feet hip-width, a soft knee bend that stays the same all rep, shoulders over the weight.', 'Neutral spine from your head to your tailbone, with the lats tight (as if squeezing oranges in your armpits).'],
      steps: [
        'Brace your trunk and set your shoulders back and down.',
        'Send the hips straight back; the weight stays in contact with your legs the whole way.',
        'Lower until your hamstrings are fully stretched and your back is still flat, then stop.',
        'Drive the hips forward and squeeze your glutes at the top without leaning back.'
      ],
      cues: ['Hips back', 'Flat back', 'Weight on your legs', 'Soft knees', 'Squeeze at the top']
    },
    a: {
      pos: 'Set a neutral spine with the ribs stacked over the pelvis and the shoulder blades down and back. Knee bend is fixed at about 15 to 30 degrees so that the shins stay close to vertical. Weight is over the middle of the foot, with the pressure slightly toward the heels.',
      path: 'The bar or the weight travels in a straight vertical line close to the legs. The depth is set by the point where you can no longer hold the spine neutral (usually mid-shin for most people), and the hips move back, not down. On the way up, the hips drive forward and the shoulders rise at the same time as the hips.',
      brace: 'Brace before the first rep: breathe into the belly and sides, keep the lats tight and the head in line with the spine. Hold that pressure through the lowering and the first part of the rise, then exhale at the top.',
      tempo: 'Lower in 2 to 3 seconds (the stretch is the point), pause briefly at the stretch if you like, and rise fast but smooth. Stop sets a few reps short of failure; a rounded back ends the set.',
      notes: [
        'The Romanian deadlift starts from the top (the weight is already in your hands) and never rests on the floor, which keeps constant tension on the hamstrings.',
        'Straps are a useful tool if your grip fails before your hamstrings do.',
        'Stiff-legged and Romanian deadlifts differ mostly in how much the knees bend and how far the weight lowers; both should be stopped by the hamstring stretch, not by the back.'
      ],
      prog: 'Add load in small steps once you can hit the top of your rep range with a flat back and a full hamstring stretch. Single-leg versions are a useful way to train the same pattern with less weight.'
    },
    mist: [
      ['Rounding the back', 'The spine bends under load, which strains the discs and the back muscles.', 'Stop higher up. Squeeze the shoulder blades back and keep the weight close to your legs.'],
      ['Squatting it down', 'Bending the knees too much turns it into a squat and the hamstrings lose their stretch.', 'Keep the knees soft and still and move only the hips back.'],
      ['Letting the weight drift away from the legs', 'It increases the load on the lower back.', 'Keep the weight in light contact with your thighs and shins all the way down and up.'],
      ['Leaning back at the top', 'The lower back overextends instead of the glutes finishing the rep.', 'Finish tall with your ribs stacked over your hips and squeeze your glutes.'],
      ['Looking up or craning the neck', 'It strains the neck and encourages the back to arch.', 'Keep your head in line with your spine and look at a spot on the floor a few feet ahead.']
    ],
    stop: ['Sharp pain or a pinching feeling in the lower back, or pain that runs down a leg.', 'A pull or sudden pain at the back of the thigh or the hip.'],
    by: {
      bb: {
        get: ['Pick the bar up from the floor or a rack with your hands just outside your legs, bend your knees slightly and stand up tall with the bar at your thighs.'],
        put: ['Lower the bar to the floor by bending your knees and hips together (never round your back) or set it back on the rack.']
      },
      db: {
        get: ['Pick up the dumbbells one at a time with a flat back and stand up holding them in front of your thighs, palms facing your legs.'],
        put: ['Lower the dumbbells to the floor with a flat back and set them down; do not drop them.']
      },
      kb: {
        get: ['Pick up the kettlebell with a flat back and hold it with both hands by the handle in front of your thighs.'],
        put: ['Lower the kettlebell to the floor with a flat back and set it down.']
      },
      band: {
        get: ['Stand on the middle of the band with your feet hip-width apart and hold the ends (or a loop) in front of your thighs, so the band is under light tension at the top.'],
        put: ['Let the band go back slowly; never let go of the handles while it is stretched.']
      },
      bw: {
        get: ['Stand on a clear patch of floor. If you are new to this, rest one hand on a wall or a rail for balance.'],
        steps: [
          'Stand with your feet hip-width apart and your knees slightly bent. Cross your arms over your chest or put your hands on your hips.',
          'Pull your shoulders back and down, lift your chest and keep a long, flat back.',
          'Push your hips straight back, as if closing a car door with your butt, and let your chest tip forward. Your knees bend only a little and stay almost still.',
          'Stop when you feel a strong stretch in the backs of your thighs and before your back begins to round.',
          'Squeeze your glutes and push your hips forward to stand up tall. Do not lean back at the top.'
        ],
        isteps: [
          'Brace your trunk, set your shoulders back and down and keep a soft, fixed knee bend.',
          'Send the hips straight back and let the chest tip forward as one piece, with the spine long.',
          'Lower until your hamstrings are fully stretched and your back is still flat, then stop.',
          'Drive the hips forward and squeeze your glutes at the top without leaning back.'
        ]
      }
    }
  });

  G.family('deadlift', {
    label: 'Deadlift', kind: 'Compound: lifting from the floor', motion: 'deadlift',
    idea: 'A deadlift lifts a weight from the floor to standing by pushing the floor away with your legs and then finishing with your hips. It is one of the best exercises for the whole back side of your body: glutes, hamstrings, back and grip.',
    feel: 'You should feel your legs, glutes and the muscles along your back working hard. A sharp pinch in the lower back means stop and check your form.',
    steps: [
      'Stand with your feet hip-width apart and {w} on the floor, close to your shins and in line with the middle of your feet.',
      'Bend your hips and knees and take hold of {w}. Pull your chest up so your back is flat, and push your knees out a little.',
      'Take a deep breath, tighten your stomach, and squeeze the handle hard, as if trying to bend it. This takes the slack out of your arms.',
      'Push the floor away with your legs. Keep {w} close to your legs and let your hips and shoulders rise at the same speed.',
      'Stand tall at the top with your glutes squeezed. To lower, push your hips back first, bend your knees once the weight is past them, and put it back on the floor under control.'
    ],
    breathe: 'Take a big breath and brace before each rep. Let it out at the top and take a fresh breath before you go down for the next one.',
    load: 'Start with a very light weight and practice the setup. A good starting weight feels easy, with plenty of reps left. Add weight in small steps and stop a rep that you cannot do with a flat back.',
    i: {
      set: ['Bar over mid-foot, shins near the bar, hands just outside your legs. Hips higher than the knees but lower than the shoulders.', 'Lats tight (squeeze the bar into your legs), chest up, neutral neck.'],
      steps: [
        'Take a big breath and brace; pull the slack out of the bar before it leaves the floor.',
        'Push the floor away. The bar stays in contact with your legs the whole way up.',
        'Lock out by squeezing the glutes with your ribs stacked over your hips; do not hyperextend.',
        'Lower by pushing your hips back first, then bend your knees as the bar passes them. Control the bar down.'
      ],
      cues: ['Bar over mid-foot', 'Slack out of the bar', 'Push the floor away', 'Bar close to your legs', 'Squeeze your glutes']
    },
    a: {
      pos: 'Set the start position with the bar over mid-foot, shoulders slightly in front of the bar, the lats engaged, the spine neutral and the hips at a height that matches your leg and torso proportions (higher for a longer torso, lower for longer arms). Grip width is just outside the knees, with a double overhand grip, a mixed grip or straps depending on load.',
      path: 'The bar travels in a straight vertical line over the mid-foot. Legs push first, then the hips extend as the bar passes the knees, so the back angle stays the same until the bar is past the knees. Finish with the hips and knees locked out and the shoulders slightly behind the bar.',
      brace: 'Take a big breath into the belly and sides, brace against it, and pull the slack out of the bar and your body before the bar leaves the floor. Hold the breath to the top, exhale, and reset between reps.',
      tempo: 'Lift smoothly and with intent; lower the bar in 1 to 2 seconds, controlled. Stop sets with a few reps left; a rep in which the lower back rounds ends the set.',
      notes: [
        'Reset the setup on each rep (touch and go is a different lift, as is the dead stop): a dead stop with a rest between reps keeps the setup clean.',
        'Use straps only once your grip is the limit, and train the grip separately.',
        'Sumo and conventional deadlifts have different hip and leg demands; choose the style that fits your body and train it consistently.'
      ],
      prog: 'Add small loads in a way that keeps your technique the same, and take lighter weeks every 3 or 4 weeks. Because the deadlift is demanding on recovery, one heavy session per week is plenty for most lifters.'
    },
    mist: [
      ['Rounding the lower back at the start', 'The spine bends under the load that the legs and hips should lift.', 'Lighten the weight, pull your chest up and tighten your lats before every rep.'],
      ['Bar drifting away from your legs', 'It makes the lift longer and the back works harder.', 'Keep the bar in contact with your legs on the way up and down.'],
      ['Jerking the bar off the floor', 'A yank skips the slack and spikes the load on the back.', 'Pull the slack out first, then push the floor away smoothly.'],
      ['Hips shooting up first', 'It turns the lift into a stiff-legged pull with the lower back doing all the work.', 'Push the floor away with your legs so that your hips and shoulders rise together.'],
      ['Hyperextending at the top', 'Leaning back puts pressure on the lower back with no benefit.', 'Finish by squeezing your glutes and standing tall, not leaning back.'],
      ['Dropping the bar from the top', 'It jars your hands and the floor and skips the lowering half.', 'Lower it under control, or stop one rep earlier.']
    ],
    stop: ['Sharp pain in the lower back, or pain that shoots down a leg.', 'A sudden pop or sharp pain in the back or hamstring.', 'Loss of grip while the weight is above your knees.'],
    by: {
      bb: {
        get: ['Load the same plates on both ends of the bar and fit the collars. Roll the bar until it is over the middle of your feet, then set your hips and grip.'],
        put: ['Lower the bar by pushing your hips back and bending your knees once the bar passes them. Set it down on the floor; do not drop it.']
      },
      db: {
        get: ['Stand with the dumbbells on the floor on either side of your feet, outside your legs. Bend your knees and hips and grip them.'],
        put: ['Lower the dumbbells to the floor by pushing your hips back and bending your knees; do not drop them.']
      },
      kb: {
        get: ['Stand with the kettlebell on the floor between your feet and grip the handle with both hands.'],
        put: ['Lower the kettlebell to the floor between your feet, back flat.']
      },
      mch: {
        get: ['Adjust the machine to your height, load a light weight and stand with your feet where the machine puts them.'],
        put: ['Lower the handles under control and set them down on the stops.']
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
