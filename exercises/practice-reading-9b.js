// ============================================================
//  PRACTICE READING TEXTS - Project 4 (class 9.b)          (written 17 Dec 2026)
//  For the Reading exercise and the reading duels; the texts in reading-9b.js stay for the printed tests only.
//  window.PRACTICE_READING[unit id] = [ { t, x, tf: [[statement, 'T' | 'F' | 'DS']], q: [[question, answer]] } ]
// ============================================================
window.PRACTICE_READING = window.PRACTICE_READING || {};
Object.assign(window.PRACTICE_READING, {

p4u1: [
  { t: "Grandpa's school",
    x: "When my grandpa was a boy, school was very different. He used to walk five kilometres to school every day, even in winter. Pupils used to write on small boards made of stone, because paper was too expensive. The classroom was heated with wood. One day, while the teacher was writing on the board, my grandpa was throwing paper balls at his friend. He got caught and he had to stay after school.",
    tf: [["Grandpa used to walk to school.", "T"], ["Paper was cheap.", "F"], ["The classroom was heated with wood.", "T"], ["Grandpa was writing on the board.", "F"], ["Grandpa had to stay after school.", "T"], ["Grandpa's friend was angry.", "DS"]],
    q: [["How far did Grandpa walk to school?", "Five kilometres."], ["What did pupils write on?", "Small boards made of stone."], ["What was Grandpa doing while the teacher was writing?", "Throwing paper balls at his friend."]] },
  { t: "The old castle",
    x: "Last weekend we visited an old castle from the 13th century. The guide told us that the walls were made of stone and the doors of iron. A rich family used to live there. They used to fight with a rival family from the next valley. While we were walking through the cellar, the lights went out for a minute. My sister screamed! The castle was interesting, but it was too cold to stay long.",
    tf: [["The castle is from the 13th century.", "T"], ["The walls were made of wood.", "F"], ["A rich family used to live there.", "T"], ["The lights went out in the tower.", "F"], ["It was too cold to stay long.", "T"], ["The guide was a woman.", "DS"]],
    q: [["What were the doors made of?", "Iron."], ["Who did the family fight with?", "A rival family from the next valley."], ["What did the sister do when the lights went out?", "She screamed."]] }
],

p4u2: [
  { t: "A young writer",
    x: "Zoe Hart is sixteen and she has written three books. She has loved writing since she was six. Her first book came out two years ago and it won an award for young writers. Since then she has appeared on TV many times. She has lived in Manchester all her life. Zoe isn't at home this week: she has gone to New York to meet her American publisher.",
    tf: [["Zoe has written three books.", "T"], ["She started writing when she was ten.", "F"], ["Her first book won an award.", "T"], ["She has lived in London all her life.", "F"], ["She has gone to New York.", "T"], ["Her books are about animals.", "DS"]],
    q: [["When did her first book come out?", "Two years ago."], ["Where has Zoe lived all her life?", "In Manchester."], ["Why has she gone to New York?", "To meet her American publisher."]] },
  { t: "The website",
    x: "My brother Jure has had a website for three years. He started it when he was twelve. He writes about computer games and new technology. Last year he won a prize for the best school website. He has already had more than fifty thousand visitors. Jure isn't famous, but he has made some money from his website. He has bought a new keyboard and a printer with it.",
    tf: [["Jure has had a website for three years.", "T"], ["He started it when he was fifteen.", "F"], ["He writes about computer games.", "T"], ["He has had fewer than ten thousand visitors.", "F"], ["He has bought a new keyboard.", "T"], ["Jure wants to be a journalist.", "DS"]],
    q: [["What prize did Jure win?", "The prize for the best school website."], ["How many visitors has he had?", "More than fifty thousand."], ["What has he bought with the money?", "A new keyboard and a printer."]] }
],

p4u3: [
  { t: "The ski accident",
    x: "Maja is a girl who loves skiing. Last winter, while she was skiing down a steep hill, she fell and hurt her knee. The doctor who examined her said it was a sprain, not a broken bone. \"You should rest for two weeks, and you might need physiotherapy,\" he said. Maja was sad because she had a competition the next week. \"I really want to ski again,\" she said. \"So do I,\" said her best friend.",
    tf: [["Maja loves skiing.", "T"], ["She hurt her elbow.", "F"], ["It was a sprain.", "T"], ["The doctor said she should rest for a month.", "F"], ["She had a competition the next week.", "T"], ["Maja's best friend is a skier too.", "DS"]],
    q: [["How did Maja hurt her knee?", "She fell while skiing."], ["How long should she rest?", "Two weeks."], ["Why was Maja sad?", "She had a competition the next week."]] },
  { t: "Healthy habits",
    x: "Our PE teacher is a man who gives great advice. He says we should eat fruit and vegetables that are full of vitamins and minerals. We should exercise every day, but we shouldn't train too hard, because we might hurt our muscles. \"I don't like fast food,\" he told us. \"Neither do I,\" said Luka. Everyone laughed, because yesterday we saw Luka with a big burger.",
    tf: [["The PE teacher gives great advice.", "T"], ["He says we should exercise every day.", "T"], ["He says we should train very hard.", "F"], ["Luka said, \"So do I.\"", "F"], ["Everyone laughed.", "T"], ["The teacher is a vegetarian.", "DS"]],
    q: [["What should we eat?", "Fruit and vegetables full of vitamins and minerals."], ["Why shouldn't we train too hard?", "We might hurt our muscles."], ["Why did everyone laugh?", "They saw Luka with a big burger yesterday."]] }
],

p4u4: [
  { t: "The brave neighbour",
    x: "Last night a burglar tried to get into the house next to ours. Our neighbour, Mrs Petek, heard a noise and decided to look outside. She saw a man climbing through the window. She didn't stop to think. She started shouting and she managed to wake up the whole street. The burglar ran away. The police said it was amazing. Mrs Petek is seventy-five, but she isn't afraid of anything.",
    tf: [["A burglar tried to get into a house.", "T"], ["Mrs Petek saw a woman.", "F"], ["She started shouting.", "T"], ["The police caught the burglar.", "F"], ["Mrs Petek is seventy-five.", "T"], ["Mrs Petek lives alone.", "DS"]],
    q: [["How did the burglar try to get in?", "Through the window."], ["What did Mrs Petek manage to do?", "Wake up the whole street."], ["What did the police say?", "It was amazing."]] },
  { t: "The dragon story",
    x: "Our English teacher asked us to write a story about a knight. I was bored at first, but then I started to enjoy it. In my story a brave knight wants to rescue a queen from a dragon. He forgets to take his sword, so he has to use his imagination. He decides to make the dragon laugh. The dragon is so amused that it lets the queen go. My teacher was amazed and gave me a top mark.",
    tf: [["The teacher asked them to write a story.", "T"], ["The writer enjoyed it from the start.", "F"], ["The knight forgets his sword.", "T"], ["The knight fights the dragon with a sword.", "F"], ["The teacher gave the writer a top mark.", "T"], ["The story was two pages long.", "DS"]],
    q: [["Who does the knight want to rescue?", "A queen."], ["What does the knight decide to do?", "Make the dragon laugh."], ["How did the teacher feel?", "Amazed."]] }
],

p4u5: [
  { t: "A solar school",
    x: "Last year solar panels were put on the roof of our school. Now most of the energy is produced by the sun. Rubbish is sorted in every classroom and paper is collected every Friday. The school garden is looked after by the eco club. Old computers are not thrown away: they are repaired and given to families who need them. Our school was given a prize for protecting the environment.",
    tf: [["Solar panels were put on the roof last year.", "T"], ["Paper is collected every Monday.", "F"], ["The garden is looked after by the eco club.", "T"], ["Old computers are thrown away.", "F"], ["The school was given a prize.", "T"], ["The solar panels were cheap.", "DS"]],
    q: [["How is most of the energy produced?", "By the sun."], ["What happens to old computers?", "They are repaired and given to families who need them."], ["Why was the school given a prize?", "For protecting the environment."]] },
  { t: "Polar bears",
    x: "Polar bears live in the Arctic, where they hunt seals on the ice. Because of global warming, the ice melts earlier every year. The bears' habitat is getting smaller and they have to swim longer distances. Some scientists say polar bears might become extinct in this century. In many countries special areas have been created to protect them, and people are asked to save energy.",
    tf: [["Polar bears live in the Arctic.", "T"], ["They hunt fish on the ice.", "F"], ["The ice melts earlier every year.", "T"], ["Their habitat is getting bigger.", "F"], ["Special areas have been created to protect them.", "T"], ["There are 20,000 polar bears in the world.", "DS"]],
    q: [["What do polar bears hunt?", "Seals."], ["Why does the ice melt earlier?", "Because of global warming."], ["What are people asked to do?", "Save energy."]] }
],

p4u6: [
  { t: "Two best friends",
    x: "Eva and Sara have been best friends since kindergarten. They get on with each other very well, but last week they fell out. Sara was jealous because Eva spent the weekend with a new girl. Eva's mum said: \"If you talk to her honestly, she will understand.\" Eva called Sara and they talked for an hour. Now they trust each other again, and the new girl is their friend too.",
    tf: [["Eva and Sara have been friends since kindergarten.", "T"], ["They have never fallen out.", "F"], ["Sara was jealous.", "T"], ["Eva's dad gave her advice.", "F"], ["The new girl is their friend now.", "T"], ["The new girl is from another country.", "DS"]],
    q: [["Why was Sara jealous?", "Eva spent the weekend with a new girl."], ["What did Eva's mum say?", "If you talk to her honestly, she will understand."], ["How long did they talk?", "For an hour."]] },
  { t: "Looking after a little brother",
    x: "My parents are quite strict, but they are fair. If I look after my little brother on Saturday, I will be allowed to go to the cinema on Sunday. If he doesn't eat his lunch, I'll have to tell Mum. He is six and he doesn't always respect the rules. If he behaves well, we will play football in the garden. My grandmother says that when my parents were teenagers, their rules were even stricter.",
    tf: [["The parents are strict but fair.", "T"], ["The writer has to look after the brother on Sunday.", "F"], ["The brother is six.", "T"], ["The brother always respects the rules.", "F"], ["Grandma says the parents' rules were stricter.", "T"], ["The writer's favourite film is a comedy.", "DS"]],
    q: [["What will the writer be allowed to do on Sunday?", "Go to the cinema."], ["What will they do if the brother behaves well?", "Play football in the garden."], ["Who says the rules used to be stricter?", "The grandmother."]] }
]

});
