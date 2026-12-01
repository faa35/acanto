/**
 * Projects shown on /projects, in this order. Add a project = add one entry here.
 * Tags are in order of importance (tiles show the first seven, the rest become "+N").
 */
export interface Project {
  slug: string;
  name: string;
  image: string;
  link: string;
  tags: string[];
}

export const PROJECTS: Project[] = [
  {
    slug: "journey-genie-v2",
    name: "Journey Genie v2",
    image: "/projects/JGv2.png",
    link: "https://github.com/faa35/journey-genie-v2",
    tags: ["Java Spring Boot", "PostgreSQL", "Gemini AI 1.5 Flash", "Docker", "MockMvc, JUnit", "HTML", "CSS", "JS", "Solo developer"],
  },
  {
    slug: "portfolio",
    name: "Personal Portfolio",
    image: "/projects/portfolio.png",
    link: "https://github.com/faa35/acanto",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel", "Spotify Web API", "Google Maps API", "Lanyard API", "OpenAI API"],
  },
  {
    slug: "journey-genie",
    name: "Journey Genie",
    image: "/projects/JG.jpg",
    link: "https://github.com/faa35/journey-genie",
    tags: ["Java Spring Boot", "PostgreSQL", "Bootstrap", "Docker", "MockMvc, JUnit", "HTML", "JS", "Group project"],
  },
  {
    slug: "ml-nn",
    name: "Machine Learning Neural Network",
    image: "/projects/ML_NN.png",
    link: "https://github.com/faa35/A4-AI",
    tags: ["Python", "Perceptron", "Naïve Bayes", "Non-linear regression", "Digit classification", "Language identification"],
  },
  {
    slug: "tictactoe",
    name: "TicTacToe with Adversarial Search",
    image: "/projects/tictactoe.png",
    link: "https://github.com/faa35/A2-AI",
    tags: ["Python", "Minimax", "Alpha-beta pruning", "MCTS", "Tkinter", "NumPy"],
  },
  {
    slug: "search",
    name: "Vacuum Search Agent",
    image: "/projects/search.png",
    link: "https://github.com/faa35/A1-AI",
    tags: ["Python", "A* search", "BFS / DFS", "UCS", "Greedy best-first", "NumPy", "heapq"],
  },
  {
    slug: "hashmap",
    name: "Collision-Resistant Hashmap",
    image: "/projects/hashtable.png",
    link: "https://github.com/faa35/CMPT-225-A5",
    tags: ["C++", "Linear probing", "DSA", "OOP", "Unit testing", "Linux", "Group project"],
  },
  {
    slug: "friendsbook",
    name: "FriendsBook Social Network",
    image: "/projects/FB.png",
    link: "https://github.com/faa35/CMPT-225-A1",
    tags: ["C++", "OOP", "DSA", "Unit testing", "Linux"],
  },
];

export const GITHUB_REPOS = "https://github.com/faa35?tab=repositories";

/**
 * Non-technical work shown on /beyond-the-code (research, writing, storytelling).
 * Each one is a wide card with a short summary. `image` can be a local path or a full URL.
 */
export interface StoryProject {
  slug: string;
  name: string;
  meta: string;
  blurb: string;
  image: string;
  link: string;
  tags: string[];
}

export const OTHER_PROJECTS: StoryProject[] = [
  {
    slug: "constantinople-istanbul",
    name: "Transformation of Constantinople into Istanbul",
    meta: "ArcGIS StoryMap · Nov 2024",
    blurb:
      "How the Theodosian Walls, the Hagia Sophia and shifting trade routes show people reshaping the city where Europe meets Asia, from Byzantium to Istanbul.",
    image: "https://www.arcgis.com/sharing/rest/content/items/0b571550b7c54ea5a4ad96a2e879acf9/resources/trGDpMPPlKNwLa7kGB8Xf.jpg?w=1200",
    link: "https://storymaps.arcgis.com/stories/0b571550b7c54ea5a4ad96a2e879acf9",
    tags: ["ArcGIS StoryMaps", "Historical geography", "Research & writing", "Byzantine & Ottoman history"],
  },
];
