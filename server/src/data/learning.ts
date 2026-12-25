export interface Learning {
  /** One free link, opened and checked on 25 December 2026. */
  link: string;
  source: string;
  /** Our own estimate, including the task. */
  hours: number;
  /** Skills to learn first. */
  needs: string[];
  /** At least one of these first. */
  needsOneOf?: string[];
  task: string;
}

export const LEARNING: Record<string, Learning> = {
  html: { link: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content", source: "MDN Web Docs", hours: 6, needs: [], task: "Build a one-page site about yourself with headings, a list, an image and a form." },
  css: { link: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics", source: "MDN Web Docs", hours: 10, needs: ["html"], task: "Style a one-page site so it reads well on both a phone and a laptop." },
  javascript: { link: "https://javascript.info/", source: "The Modern JavaScript Tutorial", hours: 25, needs: ["html"], task: "Build a to-do list page where items can be added, ticked off and removed." },
  typescript: { link: "https://www.typescriptlang.org/docs/handbook/intro.html", source: "TypeScript Handbook", hours: 10, needs: ["javascript"], task: "Convert a small JavaScript project to TypeScript with strict mode on and no errors." },
  react: { link: "https://react.dev/learn", source: "React documentation", hours: 20, needs: ["html", "css", "javascript"], task: "Build an expense tracker that adds, filters and totals expenses." },
  nextjs: { link: "https://nextjs.org/learn", source: "Next.js by Vercel", hours: 14, needs: ["react"], task: "Build a small blog with a list page and one page per post." },
  redux: { link: "https://redux.js.org/tutorials/essentials/part-1-overview-concepts", source: "Redux documentation", hours: 8, needs: ["react"], task: "Build a shopping cart whose items and total are kept in a Redux store." },
  angular: { link: "https://angular.dev/tutorials/learn-angular", source: "Angular documentation", hours: 18, needs: ["html", "css", "typescript"], task: "Build a notes app with a list, an add form and a page for each note." },
  tailwind: { link: "https://tailwindcss.com/docs/styling-with-utility-classes", source: "Tailwind CSS documentation", hours: 5, needs: ["html", "css"], task: "Rebuild one page you like using Tailwind, and make it work on a phone." },
  bootstrap: { link: "https://getbootstrap.com/docs/5.3/getting-started/introduction/", source: "Bootstrap documentation", hours: 5, needs: ["html", "css"], task: "Build a college event page with a menu, a schedule table and a sign-up form." },
  figma: { link: "https://help.figma.com/hc/en-us/sections/30880632542743-Figma-Design-for-beginners", source: "Figma Learn", hours: 6, needs: [], task: "Design three linked phone screens for a canteen ordering app and share the view link." },
  node: { link: "https://nodejs.org/learn/getting-started/introduction-to-nodejs", source: "Node.js Learn", hours: 10, needs: ["javascript"], task: "Write a command-line tool that reads a CSV file and prints a summary of it." },
  express: { link: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs", source: "MDN Web Docs", hours: 12, needs: ["node"], task: "Build a small server for a book list that can add, list, edit and delete books." },
  java: { link: "https://dev.java/learn/", source: "Dev.java by Oracle", hours: 30, needs: [], task: "Build a command-line library system that lends and returns books, using classes." },
  spring: { link: "https://spring.io/guides/gs/spring-boot", source: "Spring guides", hours: 16, needs: ["java"], task: "Build a small service that adds and lists students, and returns clear errors." },
  python: { link: "https://docs.python.org/3/tutorial/", source: "Python documentation", hours: 20, needs: [], task: "Write a program that reads a file of marks and prints the average, highest and lowest." },
  django: { link: "https://docs.djangoproject.com/en/stable/intro/tutorial01/", source: "Django documentation", hours: 16, needs: ["python", "html"], task: "Build a notice board site where a logged-in user can post and edit notices." },
  flask: { link: "https://flask.palletsprojects.com/en/stable/tutorial/", source: "Flask documentation", hours: 10, needs: ["python", "html"], task: "Build a link-saving site with a form, a list page and a database." },
  cpp: { link: "https://www.learncpp.com/", source: "LearnCpp.com", hours: 35, needs: [], task: "Build a command-line bank account program using classes and file storage." },
  csharp: { link: "https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/", source: "Microsoft Learn", hours: 25, needs: [], task: "Build a command-line contact book that saves to a file and can search by name." },
  dsa: { link: "https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet", source: "takeUforward (Striver)", hours: 60, needs: [], needsOneOf: ["python", "java", "cpp", "javascript", "csharp"], task: "Solve 30 problems across arrays, strings, linked lists, trees and sorting, and keep the solutions with short notes." },
  rest: { link: "https://restfulapi.net/", source: "REST API Tutorial", hours: 5, needs: [], task: "Write the design for a library's REST API: each address, its method, and a sample request and reply." },
  sql: { link: "https://sqlbolt.com/", source: "SQLBolt", hours: 8, needs: [], task: "Create a student and marks database, and write 10 queries that answer real questions, with at least 3 joins." },
  mysql: { link: "https://www.mysqltutorial.org/", source: "MySQL Tutorial", hours: 6, needs: ["sql"], task: "Set up a shop database in MySQL with linked tables, sample rows and one index you can explain." },
  postgresql: { link: "https://www.postgresql.org/docs/current/tutorial.html", source: "PostgreSQL documentation", hours: 6, needs: ["sql"], task: "Set up a hostel database in PostgreSQL with linked tables, and write a query using a window function." },
  mongodb: { link: "https://www.mongodb.com/docs/manual/tutorial/getting-started/", source: "MongoDB documentation", hours: 8, needs: [], task: "Store 20 recipes in MongoDB and write queries that filter, sort and group them." },
  git: { link: "https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control", source: "Pro Git book", hours: 5, needs: [], task: "Put a project on GitHub with at least 5 clear commits, one branch and one merged pull request." },
  testing: { link: "https://vitest.dev/guide/", source: "Vitest documentation", hours: 6, needs: ["javascript"], task: "Add at least 8 automated tests to a small project, including two for wrong input." },
  excel: { link: "https://www.learnfree.org/series/excel-foundations", source: "LearnFree", hours: 8, needs: [], task: "Turn a sheet of monthly expenses into a summary with a pivot table, a lookup and a chart." },
  pandas: { link: "https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html", source: "pandas documentation", hours: 10, needs: ["python"], task: "Clean a public dataset in a notebook and answer 5 questions about it." },
  powerbi: { link: "https://learn.microsoft.com/en-us/power-bi/fundamentals/desktop-getting-started", source: "Microsoft Learn", hours: 8, needs: [], task: "Build a one-page sales report with 3 visuals and a filter, then share the file and a screenshot." },
  tableau: { link: "https://help.tableau.com/current/guides/get-started-tutorial/en-us/get-started-tutorial-home.htm", source: "Tableau Help", hours: 8, needs: [], task: "Publish a dashboard with 3 linked charts on Tableau Public, which is free." },
  statistics: { link: "https://openstax.org/books/introductory-statistics-2e/pages/1-introduction", source: "OpenStax", hours: 20, needs: [], task: "Survey 30 classmates on one question, then write one page with the average, the spread and what you can conclude." },
  linux: { link: "https://ubuntu.com/tutorials/command-line-for-beginners", source: "Ubuntu tutorials", hours: 6, needs: [], task: "Write a shell script that backs up a folder and names the backup with today's date." },
  docker: { link: "https://docs.docker.com/learn/paths/get-started-with-docker-containers/", source: "Docker documentation", hours: 8, needs: ["linux"], task: "Add a Dockerfile to a project and write the steps so someone else can run it." },
  kubernetes: { link: "https://kubernetes.io/docs/tutorials/kubernetes-basics/", source: "Kubernetes documentation", hours: 16, needs: ["docker"], task: "Run a small app with 2 copies on your own computer using minikube, and save the config files." },
  aws: { link: "https://docs.aws.amazon.com/whitepapers/latest/aws-overview/introduction.html", source: "AWS documentation", hours: 12, needs: [], task: "Draw how you would host a small web app on AWS, and explain each service in a line. No AWS account or card needed." },
  azure: { link: "https://learn.microsoft.com/en-us/training/paths/microsoft-azure-fundamentals-describe-cloud-concepts/", source: "Microsoft Learn", hours: 10, needs: [], task: "Draw how you would host a small web app on Azure, and explain each service in a line. No Azure account or card needed." },
  cicd: { link: "https://docs.github.com/en/actions/get-started/quickstart", source: "GitHub documentation", hours: 6, needs: ["git"], task: "Add a GitHub Actions workflow that checks a project on every push, and show one passing run." },
};
