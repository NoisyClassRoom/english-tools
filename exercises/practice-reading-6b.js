// ============================================================
//  PRACTICE READING TEXTS - Project 1 (class 6.b)          (written 17 Dec 2026)
//  For the Reading exercise and the reading duels; the texts in reading-6b.js stay for the printed tests only.
//  window.PRACTICE_READING[unit id] = [ { t, x, tf: [[statement, 'T' | 'F' | 'DS']], q: [[question, answer]] } ]
// ============================================================
window.PRACTICE_READING = window.PRACTICE_READING || {};
Object.assign(window.PRACTICE_READING, {

p1u1: [
  { t: "My name is Zala",
    x: "Hi! My name is Zala. I am twelve years old. I am in class 6.b. My English teacher is Mr Horvat. He is tall and funny. I have got a green bag and a red pen. My desk is next to the window. My friend Tia is next to me. Her bag is yellow.",
    tf: [["Zala is twelve.", "T"], ["Zala is in class 6.a.", "F"], ["Mr Horvat is funny.", "T"], ["Zala's bag is red.", "F"], ["Tia's bag is yellow.", "T"], ["Tia is eleven.", "DS"]],
    q: [["Who is Zala's English teacher?", "Mr Horvat."], ["Where is Zala's desk?", "Next to the window."], ["What colour is Tia's bag?", "Yellow."]] },
  { t: "What is in my bag?",
    x: "This is my school bag. It is blue and black. In my bag there is a book, a notebook and an eraser. There is a pencil case with ten pencils and a ruler. My phone is not in the bag. It is at home. There is also an apple for lunch. My bag is very heavy!",
    tf: [["The bag is blue and black.", "T"], ["There are ten pencils in the pencil case.", "T"], ["The phone is in the bag.", "F"], ["There is a banana in the bag.", "F"], ["The bag is heavy.", "T"], ["The bag is new.", "DS"]],
    q: [["How many pencils are there?", "Ten."], ["Where is the phone?", "At home."], ["What is in the bag for lunch?", "An apple."]] }
],

p1u2: [
  { t: "My cousins",
    x: "I have got three cousins. Their names are Jan, Lea and Rok. They are from Maribor. Jan is fourteen, Lea is ten and Rok is six. Their mother is my aunt Petra. She is a teacher. Their father, my uncle Marko, is a doctor. On Sundays we are all at my grandparents' house. My grandma's cake is fantastic!",
    tf: [["The writer has got three cousins.", "T"], ["The cousins are from Ljubljana.", "F"], ["Rok is six.", "T"], ["Aunt Petra is a doctor.", "F"], ["On Sundays they are at the grandparents' house.", "T"], ["Jan likes football.", "DS"]],
    q: [["How old is Lea?", "Ten."], ["What is uncle Marko?", "A doctor."], ["What is fantastic?", "Grandma's cake."]] },
  { t: "Are you from Italy?",
    x: "Lucia is a new girl in our class. Is she from Spain? No, she isn't. She is from Italy. Her parents are Italian, but her grandmother is from Slovenia. Lucia is not shy. She is very friendly. Her favourite day is Friday. Is she good at English? Yes, she is! Her English is very good.",
    tf: [["Lucia is new in the class.", "T"], ["Lucia is from Spain.", "F"], ["Her grandmother is from Slovenia.", "T"], ["Lucia is shy.", "F"], ["Her favourite day is Friday.", "T"], ["Lucia has got a sister.", "DS"]],
    q: [["Where is Lucia from?", "Italy."], ["Where is her grandmother from?", "Slovenia."], ["Is Lucia good at English?", "Yes, she is."]] }
],

p1u3: [
  { t: "Tim's things",
    x: "Tim has got a lot of things. He has got a new bike and a camera. He hasn't got a mobile phone, but his brother has got one. Tim has got a parrot. Its name is Rio and it is green and red. Rio can say 'Hello!' Tim hasn't got a computer in his room, but he has got a lot of books.",
    tf: [["Tim has got a new bike.", "T"], ["Tim has got a mobile phone.", "F"], ["Tim's brother has got a phone.", "T"], ["Rio is a hamster.", "F"], ["Tim has got a lot of books.", "T"], ["Tim's brother is fifteen.", "DS"]],
    q: [["What is the parrot's name?", "Rio."], ["What colour is Rio?", "Green and red."], ["What can Rio say?", "Hello!"]] },
  { t: "Our timetable",
    x: "On Monday we have got Maths, English, History and Music. Music is my favourite subject. On Wednesday we have got PE and Science. Science is in the computer room. Have we got Art on Wednesday? No, we haven't. Art is on Thursday. Our class has got a new Geography teacher. Her name is Mrs Zupan.",
    tf: [["They have got Music on Monday.", "T"], ["Music is the writer's favourite subject.", "T"], ["Science is in the gym.", "F"], ["They have got Art on Wednesday.", "F"], ["Mrs Zupan teaches Geography.", "T"], ["Mrs Zupan is young.", "DS"]],
    q: [["What is the writer's favourite subject?", "Music."], ["When have they got Art?", "On Thursday."], ["Where is Science?", "In the computer room."]] }
],

p1u4: [
  { t: "Mia's Monday",
    x: "On Mondays Mia gets up at half past six. She has breakfast at seven o'clock. School starts at quarter to eight. At one o'clock she has lunch at school. In the afternoon she plays the piano. She does her homework at five. Dinner is at seven o'clock. Mia goes to bed at nine.",
    tf: [["Mia gets up at half past six.", "T"], ["She has breakfast at eight.", "F"], ["School starts at quarter to eight.", "T"], ["She plays the guitar.", "F"], ["She goes to bed at nine.", "T"], ["Mia likes her piano teacher.", "DS"]],
    q: [["When does Mia have lunch?", "At one o'clock."], ["What does Mia play?", "The piano."], ["When does she do her homework?", "At five."]] },
  { t: "Our band",
    x: "My friends and I have got a band. I play the guitar, Nik plays the drums and Ema plays the violin. We practise on Tuesday and Friday at four o'clock. In summer we play in the park. In winter we play in Nik's garage. Our concert is on Saturday at six o'clock. Come and listen to music with us!",
    tf: [["The writer plays the guitar.", "T"], ["Ema plays the drums.", "F"], ["They practise on Tuesday and Friday.", "T"], ["In winter they play in the park.", "F"], ["The concert is on Saturday.", "T"], ["The band has got a name.", "DS"]],
    q: [["What does Nik play?", "The drums."], ["Where do they play in winter?", "In Nik's garage."], ["What time is the concert?", "At six o'clock."]] }
],

p1u5: [
  { t: "My bedroom",
    x: "My bedroom is small and blue. There is a bed next to the window. There is a wardrobe behind the door. On the shelf there are books and a lamp. There is a desk under the shelf. My cat sleeps on the bed. There isn't a TV in my room, but there is a radio on the desk.",
    tf: [["The bedroom is blue.", "T"], ["The bed is next to the door.", "F"], ["There is a lamp on the shelf.", "T"], ["There is a TV in the room.", "F"], ["The cat sleeps on the bed.", "T"], ["The cat is black.", "DS"]],
    q: [["Where is the wardrobe?", "Behind the door."], ["What is on the shelf?", "Books and a lamp."], ["What is on the desk?", "A radio."]] },
  { t: "Our village",
    x: "I live in a small village. There is a school, a shop and a church. There isn't a cinema, but there is a big park with a swimming pool. The shop is next to the school. The library is opposite the church. There are a lot of trees and flowers. My house is near the park.",
    tf: [["The village is small.", "T"], ["There is a cinema in the village.", "F"], ["There is a swimming pool in the park.", "T"], ["The shop is next to the school.", "T"], ["The library is next to the church.", "F"], ["The school is new.", "DS"]],
    q: [["What is next to the school?", "The shop."], ["Where is the library?", "Opposite the church."], ["Where is the writer's house?", "Near the park."]] }
],

p1u6: [
  { t: "At the beach",
    x: "It is a sunny day at the beach. Dad is swimming in the sea. Mum is reading a book under an umbrella. My sister Ana is wearing a pink hat and she is making a sandcastle. My brother is eating an ice cream. And me? I am writing this text! We are having a great day.",
    tf: [["It is sunny.", "T"], ["Mum is swimming.", "F"], ["Ana is wearing a pink hat.", "T"], ["The brother is making a sandcastle.", "F"], ["They are having a great day.", "T"], ["The ice cream is chocolate.", "DS"]],
    q: [["What is Dad doing?", "Swimming in the sea."], ["Where is Mum reading?", "Under an umbrella."], ["What is the brother eating?", "An ice cream."]] },
  { t: "My grandpa",
    x: "My grandpa is old, but he is very active. He is short and slim, and he has got white hair. He has got glasses. Today he is wearing a brown jumper and old jeans. He is working in the garden. He is planting tomatoes and he is singing. My grandpa is my best friend.",
    tf: [["Grandpa is old.", "T"], ["Grandpa is tall.", "F"], ["Grandpa has got glasses.", "T"], ["He is wearing a blue jumper.", "F"], ["He is singing.", "T"], ["Grandpa is seventy.", "DS"]],
    q: [["What colour is Grandpa's hair?", "White."], ["Where is he working?", "In the garden."], ["What is he planting?", "Tomatoes."]] }
]

});
