/* ============================================================================================
   SIC exercise guides - CORE families (v0.8.0): plank ... (crunches, leg raises, rollouts, twists, anti-rotation work, carries are added with the full catalog)
   Own-words instruction. See web/sic-guide.js for how a family is used.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('plank', {
    label: 'Plank and holds', kind: 'Isometric: you hold still', motion: 'plank', unit: 'hold', loadH: 'How long',
    idea: 'A plank is a hold, not a rep. You keep your body in one straight line, from your head to your heels, while your stomach muscles work to stop your hips from sagging. Nothing moves, but the whole trunk works hard.',
    feel: 'Your stomach muscles may shake; that is normal. If you feel it in your lower back, your hips are sagging, so stop and reset.',
    steps: [
      'Lie face down on the floor. Put your forearms on the floor with your elbows right under your shoulders and your forearms parallel, pointing straight ahead.',
      'Curl your toes under and lift your body off the floor so that only your forearms and toes touch it. Your body should make one straight line from your head to your heels.',
      'Squeeze your glutes and thighs, pull your belly button in toward your spine and tuck your hips slightly under, as if trying to flatten your lower back.',
      'Look at the floor a little in front of your hands so your neck stays in line with your spine. Keep breathing in a slow, steady way.',
      'Hold for the time on your plan. Stop the set as soon as your hips sag or your back starts to arch. A shorter, perfect hold is better than a long, sloppy one.'
    ],
    breathe: 'Breathe slowly and steadily through the whole hold. Do not hold your breath; it feels like it helps, but it makes you tire faster.',
    load: 'Start with a short hold, rest, and repeat a few times. Add a little time at a time. If a full plank is too hard, do it on your knees. Only add weight (a vest or a plate on your back) when you can hold a perfect plank for a long time.',
    i: {
      set: ['Elbows under shoulders, forearms parallel (or hands clasped if that is more comfortable), feet hip-width apart or a little closer.', 'Head neutral: eyes on the floor a hand-width ahead of your fingertips.'],
      steps: [
        'Push the floor away through your forearms so your shoulder blades are spread wide, not sunken between your shoulders.',
        'Tuck the pelvis slightly (as if you were zipping up a tight pair of trousers) and squeeze your glutes and thighs so your ribs stay down over your hips.',
        'Keep the line from head to heels. Check it by picturing a broomstick along your back touching the back of your head, your upper back and your tailbone.',
        'Breathe slowly and keep the tension for the whole hold. End the set when the line breaks, not when you collapse.'
      ],
      cues: ['Straight line', 'Push the floor away', 'Squeeze glutes and thighs', 'Ribs down', 'Breathe']
    },
    a: {
      pos: 'Elbows directly under the shoulders, forearms parallel or lightly clasped. Legs are straight and the feet hip-width apart (narrower is harder). Align the ear, shoulder, hip and ankle in one line, with a slight posterior pelvic tilt so the ribs stay stacked over the pelvis instead of flaring.',
      path: 'Nothing should move: the lower ribs stay pulled toward the pelvis, the hips stay level with the shoulders, and the shoulder blades stay wrapped around the ribcage (protracted) rather than sagging. If you shake, the shaking is fine; a change in the line is not.',
      brace: 'Brace by exhaling to bring the ribs down and then bracing the abs as though you were about to be punched, while keeping a slow, quiet breathing pattern. Squeezing the glutes and quads strongly adds tension and makes the plank much harder in a short time.',
      tempo: 'Holds of 20 to 60 seconds with perfect line are enough. The way to make planks harder without longer holds is to lengthen the lever (hands farther forward), shorten the base (feet together) or add a load, rather than going past a minute.',
      notes: [
        'A long plank trains endurance of the trunk more than strength. For strength, make it harder at 20 to 30 seconds with a longer lever (hands or elbows forward), a stir-the-pot motion on a ball, or a slow plank held with maximum full-body tension.',
        'If your lower back aches before your abs tire, your pelvis is probably tipping forward. Squeeze your glutes and tuck the pelvis, or shorten the hold.'
      ],
      prog: 'Progress in this order: knee plank, full plank on forearms, plank with hands farther forward, plank with feet together, plank with one leg lifted, then added load. Change one thing at a time.'
    },
    mist: [
      ['Letting the hips sag', 'The lower back arches and the stomach muscles stop doing the work.', 'Squeeze your glutes, tuck the hips slightly and end the set the moment you cannot hold the line.'],
      ['Raising the hips into a pike', 'It makes the exercise easy and takes the work out of the abs.', 'Keep your body in one straight line; a mirror or a friend can help you check.'],
      ['Holding your breath', 'It makes you tire faster and raises your blood pressure.', 'Breathe slowly and steadily during the whole hold.'],
      ['Craning the neck up or dropping the head', 'It strains your neck and pulls your spine out of line.', 'Look at the floor a little in front of your hands and keep your neck long.'],
      ['Sinking into the shoulders', 'The shoulders hang on their joints instead of being held up by their muscles.', 'Push the floor away through your forearms so the upper back is wide and firm.']
    ],
    stop: ['Pain in the lower back (not tiredness in the muscles).', 'Pain in the front of the shoulder, or pinching in the wrists or elbows.'],
    by: {
      vest: { i: ['Add the vest weight in small steps, only after you can hold a flawless plank for 60 seconds.'] }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
