/* SIC foods data, part 2 (v0.9.0): everyday foods added on top of the Free Meal Planning Tool's 170, per 100 g (100 ml for drinks).
   Same row shape as part 1: [name, category, kcal, protein g, carbs g, fat g, 'household:grams|...', 'ml' for liquids, 'extra search words'].
   These are typical, rounded figures for generic foods (the kind found in standard food-composition tables); a packet, a restaurant or a
   recipe can differ, so for anything with a label use "Create food" and copy the label. Meals & takeaway rows are "typical" averages. */
(function (root) {
  'use strict';
  root.SICFOODS.add([
    // ---- meat, fish, eggs, soy
    ['Chicken Breast (roasted, skinless)', 'protein', 165, 31, 0, 3.6, 'breast:172|serving (4 oz):113', '', 'chicken cooked baked'],
    ['Chicken Drumstick (roasted, skinless)', 'protein', 155, 24.2, 0, 5.7, 'drumstick:70', '', 'chicken leg'],
    ['Ground Turkey (93% lean, raw)', 'protein', 150, 18.7, 0, 8.3, 'serving (4 oz):113'],
    ['Ground Turkey (93% lean, cooked)', 'protein', 213, 27.1, 0, 11.2, 'serving (4 oz):113'],
    ['Pork Tenderloin (raw)', 'protein', 120, 20.9, 0, 3.5, 'serving (4 oz):113'],
    ['Pork Tenderloin (roasted)', 'protein', 143, 26.2, 0, 3.5, 'serving (4 oz):113'],
    ['Bacon (cooked)', 'protein', 541, 37, 1.4, 41.8, 'slice:8', '', 'rasher'],
    ['Beef Ribeye Steak (grilled)', 'protein', 291, 24, 0, 21, 'serving (4 oz):113', '', 'steak'],
    ['Beef Jerky', 'protein', 410, 33.2, 11, 25.6, 'piece:20|serving (1 oz):28'],
    ['Hot Dog (beef)', 'meal', 289, 10.5, 4.2, 26, 'hot dog:45', '', 'frankfurter'],
    ['Tuna (canned in water, drained)', 'protein', 116, 25.5, 0, 0.8, 'can (drained):112'],
    ['Tuna (canned in oil, drained)', 'protein', 198, 29.1, 0, 8.2, 'can (drained):112'],
    ['Sardines (canned in oil, drained)', 'protein', 208, 24.6, 0, 11.5, 'can (drained):85'],
    ['Salmon (canned, drained)', 'protein', 138, 20.5, 0, 6, 'serving (3 oz):85'],
    ['Egg (whole, fried)', 'protein', 196, 13.6, 0.8, 14.8, 'large egg:46'],
    ['Tempeh', 'protein', 192, 20.3, 7.6, 10.8, 'serving (3 oz):85'],

    // ---- dairy
    ['Mozzarella (part-skim)', 'dairy', 254, 24.3, 2.8, 15.9, 'slice:21|string cheese:28|cup shredded:112'],
    ['Parmesan (grated)', 'dairy', 431, 38, 4.1, 29, 'tbsp:5|cup:100'],
    ['Swiss Cheese', 'dairy', 380, 26.9, 5.4, 27.8, 'slice:28'],
    ['Feta Cheese', 'dairy', 264, 14.2, 4.1, 21.3, 'cup crumbled:150'],
    ['Cream Cheese', 'dairy', 342, 5.9, 4.1, 34.2, 'tbsp:14.5'],
    ['Ricotta (part-skim)', 'dairy', 138, 11.4, 5.1, 7.9, 'cup:246'],
    ['Yogurt (plain, low-fat)', 'dairy', 63, 5.3, 7, 1.6, 'container:170|cup:245'],
    ['Sour Cream', 'dairy', 198, 2.4, 4.6, 19.4, 'tbsp:12|cup:230'],
    ['Heavy Cream', 'dairy', 340, 2.8, 2.7, 36.1, 'tbsp:15', '', 'whipping cream'],
    ['Butter (unsalted)', 'oil', 717, 0.9, 0.1, 81.1, 'tbsp:14.2|pat:5'],
    ['Ghee', 'oil', 876, 0, 0, 99.5, 'tbsp:13'],

    // ---- grains, bread, cereal
    ['White Rice (cooked)', 'grain', 130, 2.7, 28.2, 0.3, 'cup:158'],
    ['White Rice (uncooked)', 'grain', 365, 7.1, 80, 0.7, 'cup:185'],
    ['Pasta (white, cooked)', 'grain', 158, 5.8, 30.9, 0.9, 'cup:140', '', 'spaghetti noodles'],
    ['Pasta (white, uncooked)', 'grain', 371, 13, 74.7, 1.5, 'serving (2 oz):56', '', 'spaghetti noodles dry'],
    ['Pasta (whole-wheat, cooked)', 'grain', 124, 5.3, 26.5, 0.5, 'cup:140', '', 'spaghetti noodles'],
    ['Oatmeal (cooked with water)', 'grain', 71, 2.5, 12, 1.5, 'cup:234', '', 'porridge'],
    ['Couscous (cooked)', 'grain', 112, 3.8, 23.2, 0.2, 'cup:157'],
    ['Tortilla (flour)', 'grain', 306, 8, 51, 8, 'tortilla (8 in):49|tortilla (10 in):72', '', 'wrap'],
    ['Tortilla (corn)', 'grain', 218, 5.7, 44.6, 2.9, 'tortilla:26'],
    ['English Muffin', 'grain', 227, 8.7, 44, 1.8, 'muffin:57'],
    ['Bagel (plain)', 'grain', 257, 10, 50, 1.6, 'bagel:105'],
    ['Bread (rye)', 'grain', 259, 8.5, 48, 3.3, 'slice:32'],
    ['Pita Bread (white)', 'grain', 275, 9.1, 55.7, 1.2, 'pita:60'],
    ['Corn Flakes (cereal)', 'grain', 357, 7.5, 84, 0.4, 'cup:28'],
    ['Granola (typical)', 'grain', 471, 10, 64, 20, 'cup:122|quarter cup:30'],
    ['Pancakes (from mix, prepared)', 'grain', 227, 6.4, 28.3, 9.7, 'pancake (4 in):38'],
    ['Rice Cake (plain)', 'snack', 387, 8.2, 81.5, 2.8, 'cake:9'],
    ['Popcorn (air-popped)', 'snack', 387, 12.9, 77.8, 4.5, 'cup:8'],
    ['Crackers (saltine)', 'snack', 421, 9.4, 74, 9.5, 'cracker:3'],
    ['Tortilla Chips', 'snack', 489, 7, 63, 23, 'handful (1 oz):28'],
    ['Potato Chips', 'snack', 536, 7, 52.9, 34.6, 'handful (1 oz):28', '', 'crisps'],
    ['Pretzels (hard, salted)', 'snack', 380, 10, 79.8, 3.5, 'handful (1 oz):28'],

    // ---- vegetables
    ['Potato (boiled)', 'veg', 87, 1.9, 20.1, 0.1, 'medium:136'],
    ['Spinach (cooked)', 'veg', 23, 3, 3.8, 0.3, 'cup:180'],
    ['Broccoli (cooked)', 'veg', 35, 2.4, 7.2, 0.4, 'cup:156'],
    ['Celery (raw)', 'veg', 14, 0.7, 3, 0.2, 'stalk:40|cup chopped:101'],
    ['Pumpkin (canned)', 'veg', 34, 1.1, 8.1, 0.3, 'cup:245'],
    ['Edamame (shelled, cooked)', 'bean', 121, 11.9, 8.9, 5.2, 'cup:155'],
    ['Marinara Sauce (jar)', 'sauce', 56, 1.6, 9, 1.6, 'half cup:125', '', 'pasta sauce tomato'],
    ['Salsa', 'sauce', 36, 1.5, 7, 0.2, 'tbsp:16'],
    ['Hummus', 'sauce', 166, 7.9, 14.3, 9.6, 'tbsp:15|serving (2 tbsp):30', '', 'houmous chickpea dip'],
    ['Olives (green)', 'veg', 145, 1, 3.8, 15.3, 'olive:4'],
    ['Pickles (dill)', 'veg', 11, 0.3, 2.3, 0.2, 'spear:35'],

    // ---- beans
    ['Chickpeas (cooked)', 'bean', 164, 8.9, 27.4, 2.6, 'cup:164', '', 'garbanzo'],
    ['Black Beans (cooked)', 'bean', 132, 8.9, 23.7, 0.5, 'cup:172'],

    // ---- fruit
    ['Applesauce (unsweetened)', 'fruit', 42, 0.2, 11.3, 0.1, 'cup:244|snack cup:111'],
    ['Dates (Medjool)', 'fruit', 277, 1.8, 75, 0.2, 'date:24'],
    ['Dried Apricots', 'fruit', 241, 3.4, 62.6, 0.5, 'apricot:8'],
    ['Dried Cranberries (sweetened)', 'fruit', 308, 0.1, 82.4, 1.4, 'quarter cup:40'],
    ['Cherries', 'fruit', 63, 1.1, 16, 0.2, 'cup:138|cherry:8'],
    ['Pear', 'fruit', 57, 0.4, 15.2, 0.1, 'medium:178'],
    ['Blackberries', 'fruit', 43, 1.4, 9.6, 0.5, 'cup:144'],
    ['Papaya', 'fruit', 43, 0.5, 11, 0.3, 'cup:145'],
    ['Pomegranate Seeds', 'fruit', 83, 1.7, 18.7, 1.2, 'cup:174'],
    ['Lemon Juice', 'fruit', 22, 0.4, 6.9, 0.2, 'tbsp:15', 'ml'],

    // ---- nuts and seeds
    ['Trail Mix (typical)', 'nuts', 462, 14, 45, 29, 'handful (1 oz):28|cup:146'],
    ['Tahini', 'nuts', 595, 17, 21.2, 53.8, 'tbsp:15', '', 'sesame paste'],
    ['Hemp Seeds', 'nuts', 553, 31.6, 8.7, 48.8, 'tbsp:10'],

    // ---- oils and fats (by weight)
    ['Coconut Oil', 'oil', 862, 0, 0, 100, 'tbsp:13.6|tsp:4.5'],

    // ---- drinks (per 100 ml)
    ['Coffee (black)', 'drink', 1, 0.1, 0, 0, 'cup:240|mug:355', 'ml'],
    ['Tea (unsweetened)', 'drink', 1, 0, 0.2, 0, 'cup:240', 'ml'],
    ['Cola', 'drink', 42, 0, 10.6, 0, 'can:355|bottle (20 fl oz):591', 'ml', 'soda pop soft drink'],
    ['Diet Cola', 'drink', 0, 0, 0, 0, 'can:355', 'ml', 'diet soda zero'],
    ['Beer (regular)', 'drink', 43, 0.5, 3.6, 0, 'bottle or can:355', 'ml', 'lager ale'],
    ['Beer (light)', 'drink', 29, 0.2, 1.6, 0, 'bottle or can:355', 'ml', 'lager'],
    ['Red Wine', 'drink', 85, 0.1, 2.6, 0, 'glass (5 fl oz):148', 'ml'],
    ['White Wine', 'drink', 82, 0.1, 2.6, 0, 'glass (5 fl oz):148', 'ml'],
    ['Spirits (80 proof)', 'drink', 231, 0, 0, 0, 'shot (1.5 fl oz):44', 'ml', 'vodka whiskey gin rum tequila'],
    ['Sports Drink', 'drink', 26, 0, 6.4, 0, 'bottle (20 fl oz):591', 'ml', 'gatorade electrolyte'],
    ['Energy Drink', 'drink', 45, 0, 11, 0, 'can (8.4 fl oz):248|can (16 fl oz):473', 'ml'],
    ['Soy Milk (unsweetened)', 'drink', 33, 2.9, 1.7, 1.8, 'cup:243', 'ml'],
    ['Oat Milk', 'drink', 48, 1, 6.7, 1.5, 'cup:240', 'ml'],
    ['Coconut Water', 'drink', 19, 0.7, 3.7, 0.2, 'cup:240', 'ml'],

    // ---- snacks and sweets
    ['Ice Cream (vanilla)', 'snack', 207, 3.5, 23.6, 11, 'cup:132|scoop:66'],
    ['Cookies (chocolate chip)', 'snack', 488, 5.5, 65, 24, 'cookie:16'],
    ['Gummy Candy', 'snack', 343, 6.9, 77, 0.1, 'handful (1 oz):28', '', 'gummies sweets'],

    // ---- sauces and extras
    ['Honey', 'sauce', 304, 0.3, 82.4, 0, 'tbsp:21|tsp:7'],
    ['Soy Sauce', 'sauce', 53, 8.1, 4.9, 0.6, 'tbsp:16'],
    ['BBQ Sauce', 'sauce', 172, 0.8, 40.8, 0.6, 'tbsp:17|serving (2 tbsp):34', '', 'barbecue'],
    ['Ranch Dressing (typical)', 'sauce', 430, 1, 6, 45, 'tbsp:15|serving (2 tbsp):30'],

    // ---- meals and takeaway (typical averages: a restaurant or a recipe can differ a lot)
    ['Pizza (cheese, typical)', 'meal', 266, 11.4, 33, 10, 'slice:107|slice (thin crust):80'],
    ['Cheeseburger (fast food, typical)', 'meal', 252, 12.6, 27.7, 10.6, 'burger:119'],
    ['Chicken Nuggets (fast food, typical)', 'meal', 296, 15.5, 17, 18, 'nugget:16|6 pieces:96'],
    ['French Fries (fast food, typical)', 'meal', 312, 3.4, 41, 15, 'small:71|medium:117|large:154', '', 'chips'],


    // ---- a few more everyday items
    ['Arugula (raw)', 'veg', 25, 2.6, 3.7, 0.7, 'cup:20', '', 'rocket salad'],
    ['Green Peas (frozen, cooked)', 'veg', 77, 5.2, 13.6, 0.4, 'cup:160'],
    ['Asparagus (cooked)', 'veg', 22, 2.4, 4.1, 0.2, 'spear:20|cup:180'],
    ['Carrots (cooked)', 'veg', 35, 0.8, 8.2, 0.2, 'cup:156'],
    ['Green Beans (cooked)', 'veg', 35, 1.9, 7.9, 0.3, 'cup:125'],
    ['Cabbage (cooked)', 'veg', 23, 1.3, 5.5, 0.1, 'cup:150'],
    ['Figs (dried)', 'fruit', 249, 3.3, 64, 0.9, 'fig:8'],
    ['Prunes (dried)', 'fruit', 240, 2.2, 64, 0.4, 'prune:9'],
    ['Clementine', 'fruit', 47, 0.9, 12, 0.2, 'clementine:74'],
    ['Apricot (raw)', 'fruit', 48, 1.4, 11, 0.4, 'apricot:35'],
    ['Nectarine', 'fruit', 44, 1.1, 10.6, 0.3, 'nectarine:142'],
    ['Bulgur (cooked)', 'grain', 83, 3.1, 18.6, 0.2, 'cup:182'],
    ['Wild Rice (cooked)', 'grain', 101, 4, 21, 0.3, 'cup:164'],
    ['Rice Noodles (cooked)', 'grain', 108, 0.9, 24.9, 0.2, 'cup:176'],
    ['Croissant', 'grain', 406, 8.2, 45.8, 21, 'croissant:57'],
    ['Almond Flour', 'nuts', 571, 21.4, 21.4, 50, 'cup:96|quarter cup:24'],
    ['Marshmallows', 'snack', 318, 1.8, 81, 0.2, 'marshmallow:7'],
    ['Brown Sugar', 'sauce', 380, 0.1, 98, 0, 'tsp:4.6|tbsp:14'],
    ['Teriyaki Sauce', 'sauce', 89, 5.9, 15.6, 0, 'tbsp:18'],
    ['Lemonade', 'drink', 40, 0, 10.4, 0, 'cup:248|can:355', 'ml'],
    ['Tonic Water', 'drink', 34, 0, 8.8, 0, 'can:355', 'ml'],

    // ---- supplements
    ['Whey Protein Powder (typical)', 'supp', 387, 77, 6.5, 4.5, 'scoop:31', '', 'protein shake isolate concentrate'],
    ['Plant Protein Powder (typical)', 'supp', 375, 70, 10, 7, 'scoop:33', '', 'pea vegan'],
    ['Protein Bar (typical)', 'supp', 350, 33, 37, 12, 'bar:60']
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
