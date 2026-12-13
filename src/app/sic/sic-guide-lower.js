/* ============================================================================================
   SIC exercise guides - LOWER BODY families (v0.8.0): squat ... (lunges, hinges, deadlifts, hip thrusts, leg curls and extensions, calves are added with the full catalog)
   Own-words instruction. See web/sic-guide.js for how a family is used.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('squat', {
    label: 'Squat', kind: 'Compound: hips, knees and ankles all bend', motion: 'squat',
    idea: 'A squat is sitting down and standing up with {w}: your hips and knees bend together to lower you toward the floor, and your legs push you back up. It trains the big muscles of your legs and hips and teaches your body to stay strong while it moves.',
    feel: 'Your legs should feel like they are doing the work. If your lower back feels it more than your legs, lower the weight and check that you are not leaning forward.',
    steps: [
      'Stand with your feet about shoulder-width apart (a little wider is fine) and turn your toes out slightly, about 10 to 30 degrees.',
      'Take a deep breath into your belly and tighten your stomach as if you were about to be poked there. Keep your chest up and your eyes looking forward.',
      'Start the movement by pushing your hips back as if you were sitting on a chair behind you, and bend your knees at the same time. Your knees should point the same way as your toes.',
      'Go down until your thighs are about level with the floor, or as low as you can go while your heels stay flat and your back stays straight (not rounded).',
      'Push your feet into the floor, as if you were pushing the floor away, and stand up. Keep your chest up and do not let your knees cave inward.'
    ],
    breathe: 'Breathe in at the top and tighten your belly, hold that breath as you go down, and let the air out as you pass through the hardest part on the way up.',
    load: 'Begin with just your body or a light weight until the movement feels smooth, then add weight slowly. A good weight lets you do clean reps and still leaves a few reps in the tank. Use the safety arms of a rack for any bar that is heavy.',
    i: {
      set: ['Feet about shoulder-width apart, toes turned out slightly. The whole foot stays on the floor: heel, big toe and little toe.', 'Ribs stacked over your hips, a long neck, and the weight set where the exercise needs it.'],
      steps: [
        'Take a big breath into your belly and brace your abs all the way around, like you are tightening a belt around your middle.',
        'Break at the hips and knees together and sit down between your legs, keeping your knees pointing in line with your toes.',
        'Descend until your hip crease is at or below the top of your knee (or as deep as you can go with a flat back and flat feet).',
        'Drive your feet into the floor and stand up so that your hips and chest rise together. Do not let your hips shoot up first.'
      ],
      cues: ['Big breath, brace', 'Sit between your legs', 'Knees over toes', 'Whole foot on the floor', 'Hips and chest rise together']
    },
    a: {
      pos: 'Stance width and toe angle come from your hip structure: find them by squatting down slowly with no weight and noticing where your hips feel free and your knees track over the middle of your feet. Keep a tripod foot (big toe, little toe, heel) and your weight over mid-foot. Your trunk angle is set by where the weight is carried and by your proportions; a longer femur or a lower bar means more forward lean.',
      path: 'The bar (or your center of mass) travels in a vertical line over the middle of the foot. At the bottom, your lower back should stay neutral; if the pelvis tucks under ("butt wink"), that is your limit of depth for now under load, and a slightly wider stance, more toe turn-out or a heel lift might open it. The ascent mirrors the descent: knees and hips straighten at about the same rate.',
      brace: 'Breathe in deeply into your belly and sides, brace against that air, and keep it in through the sticking point (Valsalva), then breathe out at the top of the rep and reset. The pressure should push on the front, sides and back of the trunk equally so the spine is held in place.',
      tempo: 'A controlled descent of about 2 to 3 seconds, a brief pause or no pause at the bottom, and a fast but smooth ascent. Heavy sets stop a few reps short of failure; a rep that changes the path (hips shooting up, knees collapsing) ends the set.',
      notes: [
        'Test hip rotation and ankle range with a goblet squat: if you cannot keep your heels down, use a small wedge or squat shoes with a raised heel.',
        'Drive the knees out in line with the toes to keep the hips active; pushing them far beyond the line of the feet is not necessary.',
        'Foot pressure should stay in the middle and heel. If your heels lift, you are likely falling forward or lacking ankle mobility.'
      ],
      prog: 'Add small amounts of weight as long as the depth, path and bracing stay the same. Alternate heavier days with lighter high-rep or paused-squat days, and take 1 or 2 easier weeks every 6 to 10 weeks if your joints or sleep complain.'
    },
    mist: [
      ['Knees collapsing inward', 'The knee joint twists and the hips stop working as well, which is a common cause of knee pain.', 'Push your knees out so they follow your toes, and drop the weight until you can do that every rep.'],
      ['Heels lifting off the floor', 'Your weight shifts to your toes, which pushes you forward and stresses the knees.', 'Think "whole foot on the floor". Squat to a depth you can control, and try a small plate or a raised-heel shoe under your heels if your ankles are tight.'],
      ['Hips shooting up first', 'Your legs straighten while your chest tips forward, turning the squat into a lower-back lift.', 'Lighten the weight and drive your chest up at the same time as your hips.'],
      ['Rounding the lower back at the bottom', 'The spine bends under load, which can irritate the discs and the muscles around it.', 'Stop a little higher where your back stays flat. Work your hip and ankle mobility and brace harder.'],
      ['No bracing breath', 'Without pressure inside your trunk your spine is not held firmly.', 'Take a deep belly breath and tighten before every rep.'],
      ['Looking way up or down', 'Craning your neck strains it and tips your balance.', 'Look at a spot on the wall or the floor about two to three metres ahead, and keep your head in line with your spine.']
    ],
    stop: ['Sharp pain inside or at the front of the knee, or a feeling that the knee is catching or locking.', 'Pain in the lower back or shooting pain or tingling down a leg.', 'A pinch at the front of the hip at the bottom of the squat.'],
    by: {
      bb: {
        get: ['Set the bar in the rack at about the height of your upper chest and set the safety arms (or pins) just below the lowest point of your squat.', 'Step under the bar and rest it across your upper back on the muscles below your neck (never on the bone). Hold it with your hands wide enough that your shoulders are comfortable.', 'Pull your shoulder blades together, take a big breath, stand up to lift the bar off the hooks and take two or three small steps back. Set your feet and begin.'],
        put: ['Walk forward until the bar is over the hooks, then lower it until it settles. Feel for the hooks before you let go, and never let the bar rest on your neck or drop it behind you.'],
        iset: ['Set the rack so you can unrack with only a small knee bend. Use safety arms or a spotter for any heavy set.']
      },
      db: {
        get: ['Pick up the dumbbell (or dumbbells) with a flat back and stand up. For a goblet squat, hold one dumbbell up against your chest.']
      },
      kb: {
        get: ['Pick up the kettlebell with a flat back, then hold it against your chest by the sides of the handle.']
      },
      smith: {
        get: ['Set the bar at about shoulder height and the safety stops below your lowest point.', 'Step under the bar so that it rests across your upper back, with your feet a little in front of your hips. Twist your wrists to unhook the bar and begin.'],
        put: ['Twist the bar back onto the hooks at the end of the set.'],
        iset: ['Put your feet slightly forward of the bar so that your knees stay stacked over your feet as you sit down.']
      },
      bw: {
        get: ['Stand with your arms out in front of you or your hands clasped at your chest. This helps with balance.']
      },
      band: {
        get: ['Stand on the middle of the band, with your feet shoulder-width apart, and hold the ends at your shoulders. Choose a band that is easy to hold at the top.']
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
