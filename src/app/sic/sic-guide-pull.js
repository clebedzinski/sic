/* ============================================================================================
   SIC exercise guides - PULLING families (v0.8.0): curls ... (rows, pull-downs, pull-ups and back work are added with the full catalog)
   Own-words instruction. See web/sic-guide.js for how a family is used.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('curl', {
    label: 'Biceps curl', kind: 'Isolation: only the elbow bends', motion: 'curl',
    idea: 'A curl bends your elbow to lift {w} up toward your shoulder and then lowers {w} back down under control. Only the elbow moves; the rest of your body stays still.',
    feel: 'It should feel tired and pumped, with a deep working burn. If you feel it mostly in your shoulders or your lower back, the weight is too heavy or you are swinging.',
    steps: [
      'Stand tall with your feet about hip-width apart and your knees slightly bent (not locked). Let your arms hang at your sides, holding {w} {grip}.',
      'Tuck your elbows in against the sides of your ribs and keep your wrists straight. Look straight ahead.',
      'Bend your elbows and lift {w} toward your shoulders. Only your forearms move; your upper arms stay where they are.',
      'At the top, squeeze the front of your upper arm for a second. Do not let {w} rest against your shoulders.',
      'Lower {w} slowly, taking about twice as long as the lift, until your arms are almost straight again. That is one rep.'
    ],
    breathe: 'Breathe out as you lift and breathe in as you lower. Do not hold your breath.',
    load: 'Start lighter than you think you need. You should be able to do smooth reps with no swinging and feel like you could do two or three more. If your body rocks to get the weight up, it is too heavy.',
    i: {
      set: ['Feet hip-width apart, knees soft, ribs stacked over your hips. Squeeze your glutes lightly so your hips do not rock.', 'Shoulders down and back, not hunched. Elbows beside your ribs.'],
      steps: [
        'Start each rep from an almost straight arm so the biceps works through its full range.',
        'Curl by bending at the elbow only. The elbow should stay by your side; let it drift forward a little at the top and no more.',
        'Squeeze for a beat at the top without shrugging, and stop the rep when your hands reach the front of your shoulders.',
        'Lower for about 2 to 3 seconds all the way back to the start, then go again with no bounce at the bottom.'
      ],
      cues: ['Elbows pinned', 'Wrists straight', 'No swinging', 'Squeeze at the top', 'Slow lowering']
    },
    a: {
      pos: 'Stand with your feet hip-width apart, ribs stacked over the pelvis, shoulder blades gently down and back (not pinched) and neck long. The elbow joint sits just in front of the midline of your torso, with the upper arm hanging close to your side.',
      path: 'The forearm sweeps an arc around the elbow. A small forward drift of the elbow near the top is normal, but if the elbow travels far, the front of the shoulder is doing the work. At the bottom, return to a nearly straight arm: the biceps is trained well from its lengthened position, and rushing the bottom turns the rep into a half rep.',
      brace: 'Exhale as you curl and inhale on the way down. Set the trunk before the first rep (ribs down, glutes lightly tight) so nothing can rock. If your torso starts to move, the load is more than the arm can handle strictly.',
      tempo: 'Roughly 1 to 2 seconds up, a short squeeze, and 2 to 3 seconds down. Curls tolerate sets that finish a rep or two short of failure; end the set when the elbow starts to swing forward, not after.',
      notes: [
        'Hand position changes the emphasis: palms up favors the biceps, a neutral (hammer) grip adds the brachialis and the forearm, and palms down (reverse curl) loads the forearm and the brachialis most.',
        'The biceps also turns your forearm palm-up (supination). With dumbbells you can rotate your hand outward as you lift to add to the squeeze at the top.',
        'Versions that load the muscle while it is long (incline and preacher curls) build the biceps well because the effort is highest in the stretch. Use them when strict standing curls start to break down.'
      ],
      prog: 'Use double progression: stay at one weight until you can finish all your sets at the top of the rep range with the same strict form, then add your smallest jump (about 2.5 pounds or 1 kilogram per hand) and drop back to the bottom of the range.'
    },
    mist: [
      ['Swinging the weight', 'Momentum from your hips and back does part of the work, and it loads your lower back.', 'Use less weight and pause for a beat at the bottom of each rep. Standing with your back a few inches from a wall can keep you honest.'],
      ['Elbows drifting forward', 'The front of your shoulder takes over and the biceps gets less work.', 'Keep your elbows beside your ribs and end the set when you cannot keep them there.'],
      ['Cutting the range short', 'Half reps skip the stretched position, which is the most useful part for the muscle.', 'Lower until your arms are almost straight, then curl all the way up.'],
      ['Shrugging up at the top', 'Your neck and upper-back muscles finish the rep instead of your arm.', 'Keep your shoulders down and away from your ears, and stop the curl before the shrug starts.'],
      ['Bending the wrists', 'A bent wrist strains the forearm tendons where they attach at the elbow.', 'Keep a straight line from your forearm through your knuckles; lower the weight if you cannot.'],
      ['Locking your knees or leaning back', 'Leaning back to get the weight up loads the lower back.', 'Keep your knees soft and your ribs down.']
    ],
    stop: ['Sharp or pinching pain at the front of the elbow or in the crease of the arm.', 'A pop followed by sudden weakness or a bulge in the upper arm. Stop and have it looked at.'],
    by: {
      bb: {
        grip: 'with an underhand grip (palms up), hands about shoulder-width apart',
        get: ['Pick the bar up from the floor or a rack: bend your knees and hips, keep your back flat, take the bar palms up with your hands about shoulder-width apart, and stand up tall.'],
        put: ['Lower the bar to the front of your thighs, bend your knees and hips and set it on the floor. Do not drop it.'],
        iset: ['A shoulder-width grip is the usual starting point. If your wrists complain, switch to an EZ bar (the zig-zag bar), which lets your wrists angle.']
      },
      db: {
        grip: 'with your palms facing forward'
      },
      cable: {
        grip: 'with an underhand grip on the bar',
        get: ['Set the pulley at the lowest position and clip on a straight bar (or a single handle for one arm).', 'Take the bar palms up and stand a short step back from the machine so the cable is tight at the start. Keep your knees slightly bent.'],
        i: ['Because the cable pulls the whole way, there is no easy spot at the top. Keep the elbows by your sides and the wrists straight.']
      },
      mch: {
        get: ['Sit down and set the seat so your upper arms rest flat on the pad and your elbows line up with the machine\'s pivot (the round joint beside the pad).', 'Choose a light weight and start with your arms nearly straight.'],
        i: ['Keep your armpits against the top of the pad and let your upper arms stay on it the whole time.']
      },
      band: {
        grip: 'with your palms facing forward',
        get: ['Stand on the middle of the band with your feet hip-width apart and take the ends (or the handles) in your hands, palms forward. Pick a band that feels easy at the start, because it gets harder as it stretches.']
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
