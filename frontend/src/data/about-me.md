<!--
  Everything the chatbot ("Pixel") knows about Fardin lives in this file.

  How it works: every "##" or "###" heading starts a section. When a visitor asks something, the
  server picks the few sections that match the question best and only sends those to the AI, so this
  file can grow as big as you like without making each answer more expensive.

  Tips
  - One topic per section, with a clear heading ("### Journey Genie v2", "## Hobbies").
  - Write plain facts in short sentences or bullet points. Include links where they help.
  - The "## About" section is always sent, so keep it short.
  - Anything here can be repeated to visitors and is public in the repo: don't put private info here.
  - No code changes needed: save the file (the dev server picks it up right away; the live site
    updates when you push / redeploy).
-->

## About

Fardin Abdulla is a Computing Science student at Simon Fraser University (SFU) in Burnaby, BC, Canada (Vancouver time zone). He's passionate about full-stack development, artificial intelligence and data science. Online he goes by "acanto7" (Discord) and his site's nickname is "Siuuu". This website is his portfolio: acanto7.vercel.app.

## Contact

- Email: abdullafardin2202@gmail.com
- LinkedIn: https://www.linkedin.com/in/fardin-abdulla/
- GitHub: https://github.com/faa35
- Instagram: https://www.instagram.com/acanto_abdulla/
- Discord: acanto7
- Resume (PDF): https://acanto7.vercel.app/Fardin_Abdulla_Coop_Resume.pdf
- He's open to co-op / internship opportunities in software development, AI and data. The best way to reach him is email or LinkedIn.

## Education

Simon Fraser University (SFU), BSc in Computing Science, September 2022 to December 2026 (expected).
Relevant coursework: Data Structures and Algorithms, Relational Databases, Machine Learning, Client-side Web Development, Server-side Web Development, Discrete Mathematics, Numerical Analysis, Probability and Statistics, R for Data Science.

## Work experience

### Personal tutor (self-employed), January 2024 to present

- Tutors university students in Data Structures and Algorithms (DSA), math and statistics.
- His students improved their overall course grades by about 15% on average.

## Skills

- Languages: Python, C, C++, Java, JavaScript, TypeScript, HTML, CSS, R, MATLAB.
- Frameworks and libraries: React, Next.js, Node.js, Tailwind CSS, shadcn/ui, Spring / Spring Boot, MockMvc, JUnit, Matplotlib, NumPy.
- Tools and databases: PostgreSQL, AWS, Firebase, DataStax, Docker, Git and GitHub, Vercel, Render, VS Code, RStudio.
- AI / ML: Naive Bayes, neural networks, recurrent neural networks, search algorithms (BFS, DFS, UCS, A*), adversarial search (Minimax, alpha-beta pruning, Monte Carlo Tree Search), the OpenAI and Google Gemini APIs.

## Projects

### Journey Genie v2

Personal project, built solo. A rebuilt and extended version of Journey Genie, the travel-planning web app.
Tech: Java Spring Boot, PostgreSQL, Google Gemini AI 1.5 Flash, Docker, MockMvc and JUnit, HTML, CSS, JavaScript.
Code: https://github.com/faa35/journey-genie-v2

### Journey Genie

SFU group project for CMPT 276 (Introduction to Software Engineering), May to August 2024. A full-stack travel-planning web app for planning and managing trip itineraries.
- Budget tracker using the Open Exchange Rates API to track expenses in multiple currencies.
- Weather forecasts for destinations with the OpenWeatherMap API.
- Three Google Maps APIs to suggest nearby attractions, restaurants and activities.
- Secure user accounts and data storage with PostgreSQL (saved trips, routes and checklists).
- An AI travel-assistant chatbot using the Google Gemini API.
- Unit tests with JUnit and MockMvc with about 95% code coverage, plus design documents.
Tech: Java Spring Boot, HTML, CSS, JavaScript, Bootstrap, PostgreSQL, Docker.
Code: https://github.com/faa35/journey-genie

### Personal portfolio (this website)

Personal project, started October 2024. A creative portfolio with live data: what he's listening to (Spotify), his Discord status (Lanyard), a 3D map of SFU (Google Maps), little pixel creatures (piixpal), and this AI chatbot (OpenAI).
Tech: Next.js, React, TypeScript, Tailwind CSS, deployed on Vercel. The first version had a Java Spring Boot backend on Render; it now runs entirely on Next.js API routes.
Code: https://github.com/faa35/acanto

### Machine learning project

SFU CMPT 310 (Introduction to Artificial Intelligence), October to December 2024.
- A Naive Bayes classifier with Laplace smoothing for handwritten digit recognition (MNIST): about 80% accuracy.
- A three-layer deep neural network with hyperparameter tuning: about 97% accuracy on MNIST.
- A recurrent neural network for word-level language identification: about 85% accuracy.
Tech: Python, NumPy.
Code: https://github.com/faa35/A4-AI

### TicTacToe with adversarial search

SFU AI coursework. A Tic-Tac-Toe game with AI opponents using Minimax, alpha-beta pruning and Monte Carlo Tree Search (MCTS), with a Tkinter interface.
Tech: Python, NumPy, Tkinter.
Code: https://github.com/faa35/A2-AI

### Vacuum search agent

SFU AI coursework. A vacuum-cleaner agent that finds its way through a grid world using different search algorithms: BFS, DFS, uniform-cost search (UCS), greedy best-first search and A* search.
Tech: Python, NumPy, heapq.
Code: https://github.com/faa35/A1-AI

### Collision-resistant hashmap (FriendsBook)

SFU CMPT 225 (Data Structures and Programming), February to April 2024.
- A console social-network app in C++ (object-oriented) for creating, editing, searching and managing profiles.
- A collision-resistant hashmap using linear probing that cut lookup time by about 30%, and held up under heavy collisions (about 31%).
- Memory-efficient algorithms to keep profiles unique and collections sorted.
Tech: C++, OOP, data structures, unit testing, Linux.
Code: https://github.com/faa35/CMPT-225-A5 (hashmap) and https://github.com/faa35/CMPT-225-A1 (FriendsBook)

## Beyond the code

### Transformation of Constantinople into Istanbul (ArcGIS StoryMap, November 2024)

A research essay and interactive map story about how people reshaped the city where Europe meets Asia, from Byzantium to Istanbul: the Theodosian Walls, the Hagia Sophia and shifting trade routes.
Link: https://storymaps.arcgis.com/stories/0b571550b7c54ea5a4ad96a2e879acf9

## Interests

- Football: a big Cristiano Ronaldo fan (that's where "Siuuu" comes from).
- Music: his current and recently played songs show up live on the home page, straight from Spotify.
- Building playful, polished web experiences, and AI.

## About this chatbot

The assistant is called Pixel, a tiny pixel robot. It answers questions about Fardin using the notes in this file and OpenAI. It can make mistakes; for anything important, contact Fardin directly.
