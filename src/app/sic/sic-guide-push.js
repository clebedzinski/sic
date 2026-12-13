/* ============================================================================================
   SIC exercise guides - PUSHING families (v0.8.0): flat press ... (incline press, flyes, push-ups, overhead press, raises, triceps work are added with the full catalog)
   Own-words instruction. See web/sic-guide.js for how a family is used.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('hpress', {
    label: 'Chest press (lying)', kind: 'Compound: shoulders and elbows both move', motion: 'hpress',
    idea: 'A chest press pushes {w} away from your chest while you lie on your back. It works your chest, the front of your shoulders and the back of your upper arms together, so it is one of the best ways to build the upper body.',
    feel: 'It should feel like hard work in the middle of your chest and the back of your arms. If your shoulders hurt, lower the weight and check your elbow angle.',
    steps: [
      'With {w} held above your chest and your arms straight (but not snapped back), keep your upper back pressed into the bench.',
      'Breathe in and lower {w} slowly toward the middle of your chest. Let your elbows point down and out at a slant, about 45 degrees from your sides, like an arrow; do not let them flare straight out like the letter T.',
      'Stop when you reach a light touch on your chest (or about a finger-width above it) and pause for a moment. Do not bounce.',
      'Push {w} back up in a straight line until your arms are straight again, breathing out as you go.',
      'Keep your head, upper back and bottom on the bench and your feet flat on the floor for the whole rep.'
    ],
    breathe: 'Breathe in as you lower. Breathe out as you push the weight up. Do not hold your breath for the whole set.',
    load: 'Pick a weight you can lift at a steady speed with your shoulder blades staying in place, and still have a few reps left. Press in a rack with safety arms, or with a spotter, whenever the weight is challenging.',
    i: {
      set: ['Eyes under the bar (or the dumbbells held just outside your shoulders). Five points of contact: head, upper back, glutes on the bench, and both feet on the floor.', 'Shoulder blades pulled together and down, with a small arch in your lower back and your chest up.'],
      steps: [
        'Unrack or set the weight over your shoulders and take a breath into your belly to brace.',
        'Lower under control to the lower half of your chest with your elbows about 45 to 60 degrees away from your body and your wrists stacked over your elbows.',
        'Touch lightly, keep your upper back tight and push your feet into the floor.',
        'Press up and slightly back toward your shoulders so the weight finishes over your shoulder joints, with your arms straight.'
      ],
      cues: ['Shoulder blades pinned', 'Wrists stacked over elbows', 'Elbows at 45 to 60 degrees', 'Touch low on the chest', 'Feet planted']
    },
    a: {
      pos: 'Set your upper back first: draw the shoulder blades together and down, hold a modest arch in your upper and lower back, and keep your glutes on the bench. Feet go flat under your knees or slightly behind them so you can push through your whole foot. Choose a grip width that puts your forearms vertical at the bottom of the rep; for most people that is about one and a half times shoulder width.',
      path: 'The bar travels in a slight arc: from over your shoulders at the top, down and slightly toward your feet to touch the lower part of your chest, and back up and slightly toward your head to finish over the shoulder joints. Dumbbells can follow a similar arc, closing a little at the top. Keep the forearms close to vertical in the front view at all times.',
      brace: 'Take a big breath into your belly before you unrack, hold it while you lower and through the hardest part of the press, and let it out near the top. Squeeze the bar as if you are trying to bend it to turn on your lats, and press your feet into the floor so the whole body helps to drive the weight.',
      tempo: 'A controlled 2 to 3 second lowering, a short pause on the chest (it removes the stretch reflex and keeps you honest), and a fast but smooth press. Leave a few reps in reserve on heavy sets; do not grind a rep with your shoulder blades sliding out of position.',
      notes: [
        'Wrist position: the bar rests low in the palm, over the heel of the hand, so the wrist stacks over the forearm. A bent-back wrist wastes force and hurts.',
        'If the front of the shoulder bothers you, bring the elbows closer to your sides, shorten the range slightly (a pad on your chest as a stop) or use dumbbells with a neutral grip.',
        'Leg drive is part of the lift: push your feet into the floor as you press, without letting your hips leave the bench.'
      ],
      prog: 'Add weight in the smallest steps you have. A common pattern is to hold the load until you reach the top of your rep range on every set with clean form, then add a small jump and start from the bottom of the range again. Rotate in a different grip or angle every few weeks if a joint gets cranky.'
    },
    mist: [
      ['Bouncing the weight off your chest', 'The bounce does the work for you and can hurt your ribs or sternum.', 'Lower slowly and touch lightly, then press. Use a weight you can control.'],
      ['Flaring your elbows straight out', 'The shoulder joint is pinched under the collarbone, which can irritate it over time.', 'Keep your elbows at about 45 to 60 degrees from your body.'],
      ['Lifting your hips off the bench', 'It turns the press into a bridge and strains your lower back.', 'Keep your glutes on the bench and your feet planted. If the weight needs a bridge to move, it is too heavy.'],
      ['Letting your shoulder blades slide forward', 'It shifts the load to the front of the shoulder and the joint loses its stable base.', 'Pull your shoulder blades together and down before you start and keep them there.'],
      ['Bending the wrists back', 'The bar rolls back toward your fingers and the wrist takes the load.', 'Stack the wrist over the forearm with the bar low in the palm.'],
      ['Pressing unevenly', 'One side finishes sooner and your spine twists.', 'Lighten the weight and watch both hands rise at the same speed; check your grip is centred.']
    ],
    stop: ['A sharp pinch in the front of the shoulder at the bottom of the rep.', 'A sudden pop with pain or bruising in the chest or armpit area. Stop and have it checked.', 'Numbness or tingling in your hand while you press.'],
    by: {
      bb: {
        get: ['Lie on the bench so your eyes are right under the bar. Put your feet flat on the floor, wide enough to feel steady.', 'Pull your shoulder blades together and down, as if tucking them into your back pockets, and press your upper back into the bench. Keep a small natural curve in your lower back.', 'Take the bar with your hands a little wider than your shoulders, wrapping your thumbs around it. Breathe in, straighten your arms to lift the bar off the hooks and hold it over your chest.'],
        put: ['At the end of the set, move the bar back until it is over the hooks (do not aim for them while it is over your chest) and lower it until it clicks into place. If you are too tired, ask your spotter to help.'],
        iset: ['Set the rack hooks at a height where you can unrack the bar with your arms nearly straight. Set the safety arms just below chest height at the bottom of your rep.']
      },
      db: {
        grip: 'with your palms facing your feet',
        get: ['Sit on the end of the bench with a dumbbell standing on each thigh, held by the end.', 'Lie back, lifting one knee at a time to help kick each dumbbell up to chest height, and plant your feet flat on the floor.', 'Pull your shoulder blades together and down, press your upper back into the bench, and press the dumbbells up over your chest.'],
        put: ['Lower the dumbbells to rest on your thighs, one at a time, then roll up to sit and set them on the floor. Do not drop them.'],
        i: ['Let the dumbbells travel a little wider than your chest at the bottom and finish with them over your shoulders. A slight turn of the palms toward each other is fine if it makes your shoulders happier.']
      },
      mch: {
        get: ['Adjust the seat so the handles line up with the middle of your chest when you sit with your back against the pad.', 'Choose a light weight, sit up tall, pull your shoulder blades back and take the handles.'],
        i: ['Keep your back pressed to the pad and your shoulder blades back; do not let your shoulders roll forward as the handles come toward you.']
      },
      smith: {
        get: ['Set the bench in the middle of the bar, with your eyes under the bar and your feet slightly behind your knees.', 'Set the safety stops just under the bar at its lowest point, pull your shoulder blades together and down, then take the bar with a grip a little wider than your shoulders.', 'Press the bar up and twist your wrists to unhook it.'],
        i: ['The bar path is fixed, so the position of the bench matters: if the bar comes down toward your neck or belly instead of your lower chest, slide the bench until it hits the right spot.']
      },
      band: {
        get: ['Anchor the band behind you, at chest height or loop it across your upper back, and take the handles in your hands in front of your chest.'],
        i: ['A band is hardest at the top. Keep a steady speed and finish with your arms straight without snapping your elbows.']
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
