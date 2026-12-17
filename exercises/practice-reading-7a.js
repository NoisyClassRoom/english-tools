// ============================================================
//  PRACTICE READING TEXTS - Dream Team Starter (class 7.a)          (written 17 Dec 2026)
//  For the Reading exercise and the reading duels; the texts in reading-7a.js stay for the printed tests only.
//  window.PRACTICE_READING[unit id] = [ { t, x, tf: [[statement, 'T' | 'F' | 'DS']], q: [[question, answer]] } ]
// ============================================================
window.PRACTICE_READING = window.PRACTICE_READING || {};
Object.assign(window.PRACTICE_READING, {

dts0: [
  { t: "Hello from Nejc",
    x: "Hello! My name is Nejc. My surname is Kovač. You spell it K-O-V-A-Č. I'm thirteen and I'm from Ptuj. I'm in class 7.a. My best friend is Žan. He's from Ptuj too. We are in the same class. Our English teacher is Mrs Lee. She is from London and she is very kind. Welcome to our class!",
    tf: [["Nejc is thirteen.", "T"], ["Nejc is from Maribor.", "F"], ["Žan is Nejc's best friend.", "T"], ["Žan is in a different class.", "F"], ["Mrs Lee is from London.", "T"], ["Mrs Lee is young.", "DS"]],
    q: [["What is Nejc's surname?", "Kovač."], ["Where is Žan from?", "Ptuj."], ["What is Mrs Lee like?", "Very kind."]] },
  { t: "A new pupil",
    x: "Good morning! I'm Emma and I'm new here. I'm twelve. I'm from Dublin in Ireland, but my mother is from Slovenia. My father is Irish. I'm not good at Slovenian, sorry! My favourite colour is purple and my favourite animal is the horse. Are you my new friends? Thank you!",
    tf: [["Emma is new.", "T"], ["Emma is thirteen.", "F"], ["Emma's mother is from Slovenia.", "T"], ["Emma is good at Slovenian.", "F"], ["Her favourite animal is the horse.", "T"], ["Emma has got a horse.", "DS"]],
    q: [["Where is Emma from?", "Dublin, Ireland."], ["Where is her father from?", "Ireland."], ["What is her favourite colour?", "Purple."]] }
],

dts1: [
  { t: "Our volleyball team",
    x: "I'm in the school volleyball team. We are not very tall, but we are fast. Our captain is Sara. She is fourteen and she is a great player. Training is on Tuesday and Thursday. Our first match is on Saturday, the twelfth of October. Are we nervous? Yes, we are! But our coach is happy with us.",
    tf: [["The writer is in the volleyball team.", "T"], ["The players are very tall.", "F"], ["Sara is the captain.", "T"], ["Training is on Monday.", "F"], ["The first match is on Saturday.", "T"], ["The team is the best in town.", "DS"]],
    q: [["How old is Sara?", "Fourteen."], ["When is training?", "On Tuesday and Thursday."], ["Who is happy with them?", "Their coach."]] },
  { t: "Is he good?",
    x: "My brother Filip is eleven. He isn't good at football, but he is a very good chess player. He is in a chess club. His club is in the library and it's open on Wednesdays. Is Filip the best in the club? No, he isn't. His friend Ana is the best. She is only ten! They are friends, not enemies.",
    tf: [["Filip is eleven.", "T"], ["Filip is good at football.", "F"], ["The chess club is in the library.", "T"], ["Filip is the best in the club.", "F"], ["Ana is ten.", "T"], ["Ana is Filip's cousin.", "DS"]],
    q: [["What is Filip good at?", "Chess."], ["When is the club open?", "On Wednesdays."], ["Who is the best in the club?", "Ana."]] }
],

dts2: [
  { t: "At the market",
    x: "Mum and I are at the market. \"Look at those apples! They are red and big.\" \"And these tomatoes are beautiful,\" says Mum. That man is selling cheese and this lady is selling flowers. These flowers are for my grandma. Those potatoes are cheap: only one euro! Our bags are full.",
    tf: [["The apples are red and big.", "T"], ["That man is selling flowers.", "F"], ["The flowers are for Grandma.", "T"], ["The potatoes are expensive.", "F"], ["The bags are full.", "T"], ["It is Saturday.", "DS"]],
    q: [["Who is selling cheese?", "That man."], ["Who are the flowers for?", "The writer's grandma."], ["How much are the potatoes?", "One euro."]] },
  { t: "My family's photos",
    x: "This is my aunt Maja and that is my uncle Dan. These two boys are my cousins, Leo and Max. They are twins. Those people behind them are their friends. This baby is my little sister. She is one year old. That old man with the dog is my grandpa. The dog's name is Bobby.",
    tf: [["Maja is the writer's aunt.", "T"], ["Leo and Max are twins.", "T"], ["The baby is two years old.", "F"], ["The old man is the writer's uncle.", "F"], ["The dog's name is Bobby.", "T"], ["The twins are ten.", "DS"]],
    q: [["Who is Dan?", "The writer's uncle."], ["Who are the people behind the twins?", "Their friends."], ["How old is the baby?", "One year old."]] }
],

dts3: [
  { t: "The sports centre",
    x: "Our new sports centre is great! It opens at seven o'clock in the morning and closes at ten at night. The swimming pool is behind the building. The tennis courts are next to the car park. At half past four there is basketball for children. Gymnastics is at quarter to six in the big hall. The café is between the pool and the hall.",
    tf: [["The sports centre opens at seven.", "T"], ["It closes at nine.", "F"], ["The pool is behind the building.", "T"], ["Basketball is at half past five.", "F"], ["The café is between the pool and the hall.", "T"], ["The tennis courts are new.", "DS"]],
    q: [["Where are the tennis courts?", "Next to the car park."], ["When is gymnastics?", "At quarter to six."], ["Where is gymnastics?", "In the big hall."]] },
  { t: "Where is my phone?",
    x: "It's eight o'clock in the morning and I can't find my phone. It isn't on my desk. It isn't under the bed. Is it in my bag? No. Mum says, \"Look in the kitchen.\" It isn't on the table. Then my brother laughs. The phone is in his hand! He is playing a game on it. I'm late for school!",
    tf: [["It is eight o'clock.", "T"], ["The phone is on the desk.", "F"], ["Mum says, \"Look in the kitchen.\"", "T"], ["The phone is on the kitchen table.", "F"], ["The brother has got the phone.", "T"], ["The brother is older.", "DS"]],
    q: [["Who says \"Look in the kitchen\"?", "Mum."], ["Where is the phone?", "In the brother's hand."], ["What is the brother doing?", "Playing a game."]] }
],

dts4: [
  { t: "Grandma's day",
    x: "My grandma doesn't work. She gets up at six o'clock and she has a cup of tea. She doesn't watch TV in the morning. She goes for a walk with her dog. She doesn't like shopping, but she likes cooking. Does she cook every day? Yes, she does! Her soup is the best. In the evening she reads comics with me.",
    tf: [["Grandma gets up at six.", "T"], ["She watches TV in the morning.", "F"], ["She likes cooking.", "T"], ["She likes shopping.", "F"], ["She reads comics in the evening.", "T"], ["Grandma's dog is old.", "DS"]],
    q: [["What does Grandma drink in the morning?", "A cup of tea."], ["Does she cook every day?", "Yes, she does."], ["What is the best?", "Her soup."]] },
  { t: "My free time",
    x: "I don't play computer games and I don't watch a lot of TV. In my free time I ride my bike and I listen to music. My sister doesn't ride a bike. She reads books. Do we go out at the weekend? Yes, we do. We go to the lake with Dad. Does Mum come too? No, she doesn't. She works on Saturdays.",
    tf: [["The writer doesn't play computer games.", "T"], ["The writer rides a bike.", "T"], ["The sister rides a bike.", "F"], ["They go to the lake with Mum.", "F"], ["Mum works on Saturdays.", "T"], ["The lake is near their house.", "DS"]],
    q: [["What does the sister do?", "She reads books."], ["Where do they go at the weekend?", "To the lake."], ["Why doesn't Mum come?", "She works on Saturdays."]] }
],

dts5: [
  { t: "At the doctor's",
    x: "Leon is at the doctor's. He has got a cold and his head hurts. The doctor says, \"Open your mouth, please. Show me your tongue.\" Then she looks at his ears and his nose. \"Don't go to school tomorrow. Stay in bed and drink a lot of tea.\" Leon is happy. He hasn't got a test tomorrow!",
    tf: [["Leon has got a cold.", "T"], ["His leg hurts.", "F"], ["The doctor looks at his ears.", "T"], ["Leon must go to school tomorrow.", "F"], ["Leon is happy.", "T"], ["The doctor is young.", "DS"]],
    q: [["What does the doctor say first?", "Open your mouth, please."], ["What must Leon drink?", "A lot of tea."], ["Why is Leon happy?", "He hasn't got a test tomorrow."]] },
  { t: "The monster game",
    x: "My little brother has got a funny game. You draw a monster. Our monster has got three heads and six arms. It hasn't got any hair. Its eyes are big and green. \"Give the pencil to me!\" says my brother. \"Now draw ten fingers on each hand!\" Then we give the picture to Mum. She laughs and puts it on the fridge.",
    tf: [["The monster has got three heads.", "T"], ["The monster has got long hair.", "F"], ["Its eyes are green.", "T"], ["The brother wants the pencil.", "T"], ["Dad puts the picture on the fridge.", "F"], ["The brother is five.", "DS"]],
    q: [["How many arms has the monster got?", "Six."], ["Who do they give the picture to?", "Mum."], ["Where does Mum put the picture?", "On the fridge."]] }
],

dts6: [
  { t: "A picnic",
    x: "\"Let's have a picnic in the park!\" says Lana. \"Good idea!\" says Tim. \"Have we got any sandwiches?\" \"Yes, we've got some cheese sandwiches. We haven't got any crisps, but we've got some biscuits.\" \"Let's buy some juice at the shop.\" They take a big blanket and a ball. In the park they eat, play and laugh.",
    tf: [["Lana wants a picnic.", "T"], ["They've got some cheese sandwiches.", "T"], ["They've got some crisps.", "F"], ["They buy some juice.", "T"], ["They play cards in the park.", "F"], ["It is a hot day.", "DS"]],
    q: [["What sandwiches have they got?", "Cheese sandwiches."], ["What haven't they got?", "Crisps."], ["What do they take?", "A big blanket and a ball."]] },
  { t: "Making a pizza",
    x: "Today we're making a pizza. Have we got any tomatoes? Yes, we've got some. Is there any cheese? There isn't any, so Dad goes to the shop. We put some tomatoes, some cheese and some ham on the pizza. My sister doesn't like ham, so on her half there are some mushrooms. The pizza is in the oven. Let's eat!",
    tf: [["They are making a pizza.", "T"], ["They haven't got any tomatoes.", "F"], ["Dad goes to the shop for cheese.", "T"], ["The sister likes ham.", "F"], ["There are mushrooms on the sister's half.", "T"], ["The pizza is big.", "DS"]],
    q: [["Why does Dad go to the shop?", "There isn't any cheese."], ["What do they put on the pizza?", "Tomatoes, cheese and ham."], ["What is on the sister's half?", "Mushrooms."]] }
]

});
