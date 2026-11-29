/**
 * Projects shown on /projects. Add a project = add one entry here.
 * The first entry marked `featured` gets the big 2×2 tile; tags are in order of importance
 * (small tiles show the first three, the rest become "+N").
 */
export interface Project {
  slug: string;
  name: string;
  kind: string;
  image: string;
  link: string;
  tags: string[];
  featured?: boolean;
}

export const PROJECTS: Project[] = [
  {
    slug: "journey-genie-v2",
    name: "Journey Genie v2",
    kind: "Personal project",
    image: "/projects/JGv2.png",
    link: "https://github.com/faa35/journey-genie-v2",
    tags: ["Java Spring Boot", "PostgreSQL", "Gemini AI 1.5 Flash", "Docker", "MockMvc, JUnit", "HTML", "CSS", "JS", "Solo developer"],
    featured: true,
  },
  {
    slug: "portfolio",
    name: "Personal Portfolio",
    kind: "Personal project",
    image: "/projects/portfolio.png",
    link: "https://github.com/faa35/acanto",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel", "Last.fm API", "Google Maps API", "Lanyard API", "OpenAI API"],
  },
  {
    slug: "journey-genie",
    name: "Journey Genie",
    kind: "SFU project",
    image: "/projects/JG.jpg",
    link: "https://github.com/faa35/journey-genie",
    tags: ["Java Spring Boot", "PostgreSQL", "Bootstrap", "Docker", "MockMvc, JUnit", "HTML", "JS", "Group project"],
  },
  {
    slug: "ml-nn",
    name: "Machine Learning Neural Network",
    kind: "SFU project",
    image: "/projects/ML_NN.png",
    link: "https://github.com/faa35/A4-AI",
    tags: ["Python", "Perceptron", "Naïve Bayes", "Non-linear regression", "Digit classification", "Language identification"],
  },
  {
    slug: "tictactoe",
    name: "TicTacToe with Adversarial Search",
    kind: "SFU project",
    image: "/projects/tictactoe.png",
    link: "https://github.com/faa35/A2-AI",
    tags: ["Python", "Minimax", "Alpha-beta pruning", "MCTS", "Tkinter", "NumPy"],
  },
  {
    slug: "search",
    name: "Vacuum Search Agent",
    kind: "SFU project",
    image: "/projects/search.png",
    link: "https://github.com/faa35/A1-AI",
    tags: ["Python", "A* search", "BFS / DFS", "UCS", "Greedy best-first", "NumPy", "heapq"],
  },
  {
    slug: "hashmap",
    name: "Collision-Resistant Hashmap",
    kind: "SFU project",
    image: "/projects/hashtable.png",
    link: "https://github.com/faa35/CMPT-225-A5",
    tags: ["C++", "Linear probing", "DSA", "OOP", "Unit testing", "Linux", "Group project"],
  },
  {
    slug: "friendsbook",
    name: "FriendsBook Social Network",
    kind: "SFU project",
    image: "/projects/FB.png",
    link: "https://github.com/faa35/CMPT-225-A1",
    tags: ["C++", "OOP", "DSA", "Unit testing", "Linux"],
  },
];

export const GITHUB_REPOS = "https://github.com/faa35?tab=repositories";
