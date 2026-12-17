// ============================================================
//  PRACTICE READING TEXTS - Project 2 (class 7.b, 7.c)          (written 17 Dec 2026)
//  For the Reading exercise and the reading duels; the texts in reading-7bc.js stay for the printed tests only.
//  window.PRACTICE_READING[unit id] = [ { t, x, tf: [[statement, 'T' | 'F' | 'DS']], q: [[question, answer]] } ]
// ============================================================
window.PRACTICE_READING = window.PRACTICE_READING || {};
Object.assign(window.PRACTICE_READING, {

p2u1: [
  { t: "Gal's week",
    x: "Gal is twelve and his birthday is on the third of May. He always gets up at seven o'clock and he usually has cereal for breakfast. He often cycles to school, but when it rains his dad drives him. Gal never does his homework in the morning. On Wednesdays he goes to judo. He sometimes helps with the housework: he takes the rubbish out and he feeds the cat.",
    tf: [["Gal's birthday is on the third of May.", "T"], ["He always gets up at six o'clock.", "F"], ["His dad drives him when it rains.", "T"], ["He does his homework in the morning.", "F"], ["He goes to judo on Wednesdays.", "T"], ["Gal's cat is grey.", "DS"]],
    q: [["What does Gal usually have for breakfast?", "Cereal."], ["When does Gal go to judo?", "On Wednesdays."], ["How does Gal help with the housework?", "He takes the rubbish out and feeds the cat."]] },
  { t: "Twins, but different",
    x: "Lara and Lina are twins. Their birthday is on the twelfth of January. They look the same, but they are very different. Lara gets up early and she always makes her bed. Lina gets up late and she never makes her bed. Lara reads a lot. Lina watches TV and plays basketball. Lara washes the dishes on Mondays and Lina does it on Tuesdays. They often argue, but they are best friends.",
    tf: [["Lara and Lina are twins.", "T"], ["Their birthday is in December.", "F"], ["Lina always makes her bed.", "F"], ["Lina plays basketball.", "T"], ["They are best friends.", "T"], ["Lara is the older twin.", "DS"]],
    q: [["When is their birthday?", "On the twelfth of January."], ["What does Lara do a lot?", "She reads."], ["Who washes the dishes on Tuesdays?", "Lina."]] }
],

p2u2: [
  { t: "At the safari park",
    x: "We are at the safari park today. Look! The giraffes are eating leaves from the tall trees. Two zebras are running next to our car. Giraffes usually live in Africa and they eat plants. A lion is sleeping under a tree. Lions sleep for about twenty hours a day! Now a monkey is sitting on our car and it is eating my sandwich. My little brother is laughing, but I'm not!",
    tf: [["The giraffes are eating leaves.", "T"], ["The zebras are sleeping.", "F"], ["Lions sleep for about twenty hours a day.", "T"], ["A monkey is sitting on the car.", "T"], ["The writer is laughing.", "F"], ["The safari park is in Slovenia.", "DS"]],
    q: [["What do giraffes eat?", "Plants (leaves)."], ["Where is the lion sleeping?", "Under a tree."], ["What is the monkey eating?", "The writer's sandwich."]] },
  { t: "Dolphins",
    x: "Dolphins live in seas and oceans all over the world. They are mammals, not fish: they breathe air and they feed their babies with milk. Dolphins usually live in groups. They are very clever and they talk to each other with sounds. Right now scientists in Piran are watching a group of dolphins. The dolphins are jumping and playing near a boat. The scientists are taking photos.",
    tf: [["Dolphins are mammals.", "T"], ["Dolphins breathe air.", "T"], ["Dolphins usually live alone.", "F"], ["The dolphins are sleeping near the boat.", "F"], ["The scientists are taking photos.", "T"], ["The scientists are from Ljubljana.", "DS"]],
    q: [["How do dolphins feed their babies?", "With milk."], ["How do dolphins talk to each other?", "With sounds."], ["Where are the scientists watching dolphins?", "In Piran."]] }
],

p2u3: [
  { t: "A trip to Vienna",
    x: "Last spring our class visited Vienna. We travelled by train and the journey was four hours long. The weather was sunny. In the morning we visited a big palace and in the afternoon we walked in the park. We stayed in a small hotel near the station. The food was good, but the beds were hard. On the last day I bought a postcard for my grandma.",
    tf: [["The class visited Vienna.", "T"], ["They travelled by bus.", "F"], ["The weather was sunny.", "T"], ["The hotel was near the station.", "T"], ["The beds were soft.", "F"], ["The palace was very old.", "DS"]],
    q: [["How long was the journey?", "Four hours."], ["What did they visit in the morning?", "A big palace."], ["What did the writer buy for Grandma?", "A postcard."]] },
  { t: "Camping by the lake",
    x: "In August we camped by a lake for a week. On the first day it rained and our tent was wet. We were not happy! Then the weather changed. We swam in the lake every morning and we played volleyball. In the evening my dad cooked sausages and we talked until late. On the last day my sister lost her passport, but we found it in her bag. It was a great holiday.",
    tf: [["They camped for a week.", "T"], ["It was sunny on the first day.", "F"], ["They swam every morning.", "T"], ["Mum cooked sausages.", "F"], ["The sister lost her passport.", "T"], ["The lake was cold.", "DS"]],
    q: [["Why was the tent wet?", "It rained."], ["What did they play?", "Volleyball."], ["Where was the passport?", "In the sister's bag."]] }
],

p2u4: [
  { t: "Shopping for a cake",
    x: "Mum and I are making a chocolate cake. How much flour do we need? We need two cups. How many eggs? Four. We haven't got any butter, so I go to the shop. I buy some butter and a lot of chocolate. There isn't much sugar at home, so I buy some sugar too. At home we mix everything in a big bowl. The cake is ready in forty minutes.",
    tf: [["They are making a chocolate cake.", "T"], ["They need four eggs.", "T"], ["They have got a lot of butter.", "F"], ["The writer buys some sugar.", "T"], ["The cake is ready in twenty minutes.", "F"], ["The writer's sister helps.", "DS"]],
    q: [["How much flour do they need?", "Two cups."], ["Why does the writer go to the shop?", "They haven't got any butter."], ["Where do they mix everything?", "In a big bowl."]] },
  { t: "School lunch",
    x: "In our school we have lunch at half past twelve. On Mondays there is soup and some bread. On Wednesdays we usually have meat with potatoes and vegetables. Friday is pizza day, and everybody is happy! There isn't any ice cream, but there is a lot of fruit. We take a plate, a knife, a fork and a spoon. How much water do we drink? A lot!",
    tf: [["Lunch is at half past twelve.", "T"], ["There is soup on Mondays.", "T"], ["Friday is fish day.", "F"], ["There is ice cream every day.", "F"], ["There is a lot of fruit.", "T"], ["The cook is called Marta.", "DS"]],
    q: [["What is there on Mondays?", "Soup and some bread."], ["What day is pizza day?", "Friday."], ["What do they take?", "A plate, a knife, a fork and a spoon."]] }
],

p2u5: [
  { t: "Lake Bled and Lake Bohinj",
    x: "Lake Bled and Lake Bohinj are two famous lakes in the north of Slovenia. Lake Bohinj is bigger than Lake Bled, but Lake Bled is more famous. It has got a small island with a church. Lake Bohinj is colder and quieter. The mountains around Bohinj are higher. Many tourists say that Bled is the most beautiful place in Slovenia.",
    tf: [["Both lakes are in the north of Slovenia.", "T"], ["Lake Bled is bigger than Lake Bohinj.", "F"], ["Lake Bled has got an island.", "T"], ["Lake Bohinj is warmer.", "F"], ["The mountains around Bohinj are higher.", "T"], ["Lake Bled is the deepest lake in Slovenia.", "DS"]],
    q: [["Which lake is more famous?", "Lake Bled."], ["What is on the island?", "A church."], ["What do many tourists say about Bled?", "It is the most beautiful place in Slovenia."]] },
  { t: "The Sahara",
    x: "The Sahara is the biggest hot desert in the world. It is in the north of Africa. It is bigger than Europe! In the day it is very hot, but at night it is colder than you think. There is very little water. Camels live there because they can walk for days without water. The Nile, the longest river in Africa, flows to the east of the Sahara.",
    tf: [["The Sahara is in Africa.", "T"], ["The Sahara is smaller than Europe.", "F"], ["It is cold at night.", "T"], ["There is a lot of water.", "F"], ["The Nile is the longest river in Africa.", "T"], ["Ten million people live in the Sahara.", "DS"]],
    q: [["Where is the Sahara?", "In the north of Africa."], ["Why can camels live there?", "They can walk for days without water."], ["Which river flows to the east of the Sahara?", "The Nile."]] }
],

p2u6: [
  { t: "The school play",
    x: "Next month our class is going to perform a play in the school theatre. It's a comedy about a funny king. Tim is going to be the king and Sara is going to be the queen. I'm not going to act. I'm going to help the director with the music. We are going to practise every Thursday after school. The audience is going to be our parents and teachers.",
    tf: [["The play is a comedy.", "T"], ["Tim is going to be the king.", "T"], ["The writer is going to act.", "F"], ["They are going to practise on Fridays.", "F"], ["Parents are going to watch.", "T"], ["The play is going to be long.", "DS"]],
    q: [["What is the play about?", "A funny king."], ["Who is going to be the queen?", "Sara."], ["What is the writer going to do?", "Help the director with the music."]] },
  { t: "My favourite series",
    x: "My favourite series is about a family of detectives. It's on TV every Tuesday evening. The actors are excellent and the stories are exciting. My mum doesn't like it. She prefers documentaries about animals. My brother likes cartoons and comedies. Tonight there is a new episode, so I'm going to finish my homework early. Tomorrow I'm going to talk about it with my friends.",
    tf: [["The series is about detectives.", "T"], ["It's on TV on Wednesday.", "F"], ["Mum likes the series.", "F"], ["The brother likes cartoons.", "T"], ["The writer is going to finish homework early.", "T"], ["The series has got five seasons.", "DS"]],
    q: [["When is the series on TV?", "Every Tuesday evening."], ["What does Mum prefer?", "Documentaries about animals."], ["What is the writer going to do tomorrow?", "Talk about it with friends."]] }
]

});
