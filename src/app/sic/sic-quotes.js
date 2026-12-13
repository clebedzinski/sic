/* ============================================================================================
   SIC quotes (v0.4.1): short quotes for the rest-over screen, always shown with the speaker's name.
   Only quotes whose speaker could be traced to a source are in here (the source is kept next to each one);
   the well-known ones nobody can source (Churchill's "courage to continue", Bruce Lee's "10,000 kicks",
   Gandhi's "indomitable will", ...) are deliberately left out.   [ text, speaker, source ]
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  if (!SIC || !SIC.msgs || !SIC.msgs.QUOTES) return;
  var Q = [
    ['The last three or four reps is what makes the muscle grow.', 'Arnold Schwarzenegger', 'Pumping Iron (1977)'],
    ['There are no shortcuts — everything is reps, reps, reps.', 'Arnold Schwarzenegger', 'Total Recall (2012)'],
    ['If you don’t find the time, if you don’t do the work, you don’t get the results.', 'Arnold Schwarzenegger', 'The New Encyclopedia of Modern Bodybuilding (1998)'],
    ['Strength does not come from winning. Your struggles develop your strengths.', 'Arnold Schwarzenegger', 'Boston Globe interview (1982)'],
    ['You can’t climb the ladder of success with your hands in your pockets.', 'Arnold Schwarzenegger', 'USC commencement speech (2009)'],
    ['None of my rules of success will work unless you do.', 'Arnold Schwarzenegger', 'USC commencement speech (2009)'],
    ['The Iron never lies to you.', 'Henry Rollins', 'The Iron and the Soul, Details (1994)'],
    ['I hated every minute of it. But I said to myself, ‘Suffer now, and live the rest of your life as a champion.’', 'Muhammad Ali', 'quoted in Newsweek (1978)'],
    ['I’ve failed over and over and over again in my life. And that is why I succeed.', 'Michael Jordan', 'Nike ad, quoted in Nike Culture (1998)'],
    ['Far better it is to dare mighty things, to win glorious triumphs, even though checkered by failure…', 'Theodore Roosevelt', 'The Strenuous Life (1899)'],
    ['Far and away the best prize that life offers is the chance to work hard at work worth doing.', 'Theodore Roosevelt', 'Address in Syracuse (1903)'],
    ['If there is no struggle, there is no progress.', 'Frederick Douglass', 'West India Emancipation speech (1857)'],
    ['Never give in, never give in, never, never, never, never—in nothing, great or small, large or petty—never give in except to convictions of honour and good sense.', 'Winston Churchill', 'Harrow School (1941)'],
    ['To strive, to seek, to find, and not to yield.', 'Alfred, Lord Tennyson', 'Ulysses (1842)'],
    ['Ever tried. Ever failed. No matter. Try again. Fail again. Fail better.', 'Samuel Beckett', 'Worstward Ho (1983)'],
    ['Well done is better than well said.', 'Benjamin Franklin', 'Poor Richard’s Almanack (1737)'],
    ['We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant', 'The Story of Philosophy (1926), on Aristotle'],
    ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus', 'Discourses 3.23'],
    ['It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.', 'Seneca', 'Letters to Lucilius 104'],
    ['The impediment to action advances action. What stands in the way becomes the way.', 'Marcus Aurelius', 'Meditations 5.20'],
    ['Waste no more time arguing about what a good man should be. Be one.', 'Marcus Aurelius', 'Meditations 10.16'],
    ['A journey of a thousand miles begins with a single step.', 'Lao Tzu', 'Tao Te Ching 64'],
    ['No human is limited.', 'Eliud Kipchoge', 'INEOS 1:59 Challenge (2019)'],
    ['It ain’t about how hard you hit. It’s about how hard you can get hit and keep moving forward.', 'Rocky Balboa (Sylvester Stallone)', 'Rocky Balboa (2006)']
  ];
  Q.forEach(function (a) { SIC.msgs.QUOTES.push({ q: a[0], who: a[1], src: a[2] }); });
})();
