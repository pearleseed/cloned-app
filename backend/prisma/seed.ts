import { PrismaClient, GlobalRole, QuestionType } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting seed with extensive realistic data...");

  // Clean up existing data to avoid duplicates (bottom-up based on relations)
  await prisma.answer.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.questionOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.quiz.deleteMany();
  
  await prisma.lessonProgress.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.training.deleteMany();
  
  await prisma.guideVersion.deleteMany();
  await prisma.guide.deleteMany();
  
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();

  // 1. Roles & Permissions
  const adminRole = await prisma.role.upsert({
    where: { name: "PROJECT_ADMIN" },
    update: {},
    create: {
      name: "PROJECT_ADMIN",
      description: "Project Administrator",
    },
  });

  const memberRole = await prisma.role.upsert({
    where: { name: "MEMBER" },
    update: {},
    create: {
      name: "MEMBER",
      description: "Project Member",
    },
  });

  const permissions = await Promise.all(
    [
      ["guide", "read"],
      ["training", "read"],
      ["quiz", "read"],
      ["quiz", "attempt"],
      ["project", "read"],
      ["guide", "create"],
      ["training", "create"],
      ["quiz", "create"],
    ].map(([resource, action]) =>
      prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        update: {},
        create: { resource, action },
      }),
    ),
  );

  const readPermissionIds = new Set(
    permissions
      .filter((permission) => permission.action === "read" || permission.action === "attempt")
      .map((permission) => permission.id),
  );

  await Promise.all(
    permissions.flatMap((permission) => {
      const roleIds = [adminRole.id];
      if (readPermissionIds.has(permission.id)) {
        roleIds.push(memberRole.id);
      }

      return roleIds.map((roleId) =>
        prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId,
            permissionId: permission.id,
          },
        }),
      );
    }),
  );

  // 2. Users
  const passwordHash = await argon2.hash("password123");

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      firstName: "Admin",
      lastName: "User",
      passwordHash,
      globalRole: GlobalRole.SUPER_ADMIN,
    },
  });

  const normalUser = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      email: "user@example.com",
      firstName: "Normal",
      lastName: "User",
      passwordHash,
      globalRole: GlobalRole.MEMBER,
    },
  });
  
  const janeDoe = await prisma.user.upsert({
    where: { email: "jane.doe@example.com" },
    update: {},
    create: {
      email: "jane.doe@example.com",
      firstName: "Jane",
      lastName: "Doe",
      passwordHash,
      globalRole: GlobalRole.MEMBER,
    },
  });

  const johnSmith = await prisma.user.upsert({
    where: { email: "john.smith@example.com" },
    update: {},
    create: {
      email: "john.smith@example.com",
      firstName: "John",
      lastName: "Smith",
      passwordHash,
      globalRole: GlobalRole.MEMBER,
    },
  });
  
  const emilyChen = await prisma.user.upsert({
    where: { email: "emily.chen@example.com" },
    update: {},
    create: {
      email: "emily.chen@example.com",
      firstName: "Emily",
      lastName: "Chen",
      passwordHash,
      globalRole: GlobalRole.MEMBER,
    },
  });

  // 3. Projects
  const project1 = await prisma.project.create({
    data: {
      name: "Company Onboarding",
      description: "Welcome to Acme Corp! Essential resources and training for all new employees.",
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: "Engineering Excellence",
      description: "Technical resources, coding standards, architecture guides, and best practices for the engineering department.",
    },
  });
  
  const project3 = await prisma.project.create({
    data: {
      name: "Sales & Marketing Enablement",
      description: "Resources, playbooks, and training materials for the sales and marketing teams.",
    },
  });

  // 4. Assign users to projects
  // Project 1 (Everyone is here)
  await prisma.projectMember.createMany({
    data: [
      { userId: adminUser.id, projectId: project1.id, roleId: adminRole.id },
      { userId: normalUser.id, projectId: project1.id, roleId: memberRole.id },
      { userId: janeDoe.id, projectId: project1.id, roleId: memberRole.id },
      { userId: johnSmith.id, projectId: project1.id, roleId: memberRole.id },
      { userId: emilyChen.id, projectId: project1.id, roleId: memberRole.id },
    ]
  });

  // Project 2 (Engineering)
  await prisma.projectMember.createMany({
    data: [
      { userId: janeDoe.id, projectId: project2.id, roleId: adminRole.id },
      { userId: johnSmith.id, projectId: project2.id, roleId: memberRole.id },
      { userId: adminUser.id, projectId: project2.id, roleId: memberRole.id },
    ]
  });

  // Project 3 (Sales/Marketing)
  await prisma.projectMember.createMany({
    data: [
      { userId: emilyChen.id, projectId: project3.id, roleId: adminRole.id },
      { userId: normalUser.id, projectId: project3.id, roleId: memberRole.id },
      { userId: adminUser.id, projectId: project3.id, roleId: adminRole.id },
    ]
  });

  // 5. Trainings (created first without relatedQuizIds, will be updated after quizzes are created)
  const training1 = await prisma.training.create({
    data: {
      projectId: project1.id,
      title: "Workplace Safety & Compliance",
      description: "Learn the basics of workplace safety, emergency protocols, and essential compliance policies.",
      isPublished: true,
      lessons: {
        create: [
          {
            title: "Introduction to Safety",
            content: "Safety is everyone’s responsibility. In this lesson, we cover the general guidelines for keeping our workplace safe. Always be aware of your surroundings and report any hazards immediately.",
            order: 1,
          },
          {
            title: "Emergency Exits & Evacuation",
            content: "Know where your emergency exits are located. In the event of an alarm, proceed calmly to the nearest exit. Do not use the elevators. Assemble at the designated safe zone.",
            order: 2,
          },
          {
            title: "First Aid Basics",
            content: "First aid kits are located in every break room. If someone is injured, do not move them unless they are in immediate danger. Call emergency services and notify the office manager.",
            order: 3,
          },
          {
            title: "Data Privacy Compliance",
            content: "Protecting customer data is our top priority. Never share passwords, lock your computer when you step away, and always use secure networks when working remotely.",
            order: 4,
          }
        ],
      },
    },
  });

  const _training2 = await prisma.training.create({
    data: {
      projectId: project1.id,
      title: "Company Core Values",
      description: "Discover what drives us, our mission, and how we work together to achieve our goals.",
      isPublished: true,
      lessons: {
        create: [
          {
            title: "Our Mission",
            content: "Our mission is to build the best products that empower our customers. We strive for excellence in everything we do.",
            order: 1,
          },
          {
            title: "Integrity and Trust",
            content: "We believe in being honest, transparent, and doing the right thing, even when no one is looking. Trust is the foundation of our relationships with customers and each other.",
            order: 2,
          },
          {
            title: "Innovation",
            content: "We encourage creative thinking and bold ideas. Don't be afraid to challenge the status quo and propose better ways of doing things.",
            order: 3,
          }
        ]
      }
    }
  });

  // Project 2: Engineering Trainings
  const training3 = await prisma.training.create({
    data: {
      projectId: project2.id,
      title: "Git Workflow & Version Control",
      description: "Learn how we use Git to manage our source code effectively and collaborate as a team.",
      isPublished: true,
      lessons: {
        create: [
          {
            title: "Branching Strategy",
            content: "We follow a feature-branch workflow. Always branch off `main` for new features or bug fixes. Name your branches descriptively, e.g., `feature/login-page` or `bugfix/header-alignment`.",
            order: 1,
          },
          {
            title: "Pull Requests and Code Review",
            content: "All code must be reviewed before merging into `main`. Create a Pull Request (PR) and assign at least one reviewer. Ensure all tests pass in CI/CD before requesting a review.",
            order: 2,
          },
          {
            title: "Resolving Conflicts",
            content: "Merge conflicts happen. When they do, communicate with your teammates to understand the changes. Always test your code locally after resolving a conflict.",
            order: 3,
          }
        ]
      }
    }
  });

  const training4 = await prisma.training.create({
    data: {
      projectId: project2.id,
      title: "Secure Coding Practices",
      description: "Essential security principles every engineer must know to build secure software.",
      isPublished: true,
      lessons: {
        create: [
          {
            title: "Input Validation",
            content: "Never trust user input. Always validate and sanitize data on the server side to prevent injection attacks (e.g., SQL injection, XSS).",
            order: 1,
          },
          {
            title: "Authentication & Authorization",
            content: "Ensure proper access controls are in place. Verify the user's identity and check if they have the correct permissions before allowing them to access or modify resources.",
            order: 2,
          }
        ]
      }
    }
  });

  // Project 3: Sales/Marketing Trainings
  const _training5 = await prisma.training.create({
    data: {
      projectId: project3.id,
      title: "Effective Sales Pitching",
      description: "Learn how to deliver a compelling sales pitch and handle objections with confidence.",
      isPublished: true,
      lessons: {
        create: [
          {
            title: "Understanding the Customer",
            content: "Before you pitch, you need to understand the customer's pain points. Ask open-ended questions to uncover their needs.",
            order: 1,
          },
          {
            title: "Structuring Your Pitch",
            content: "Start with a strong hook. Follow up with value propositions that directly address the customer's pain points. End with a clear call to action.",
            order: 2,
          },
          {
            title: "Handling Objections",
            content: "When a customer raises a concern, listen actively. Acknowledge their concern, address it with facts, and pivot back to the value of our product.",
            order: 3,
          }
        ]
      }
    }
  });

  const _training6 = await prisma.training.create({
    data: {
      projectId: project1.id,
      title: "Diversity and Inclusion",
      description: "Our commitment to building a diverse and inclusive workplace.",
      isPublished: true,
      lessons: {
        create: [
          {
            title: "What is Diversity?",
            content: "Diversity encompasses the different characteristics that make individuals unique. This includes, but is not limited to, race, ethnicity, gender, sexual orientation, age, and physical abilities.",
            order: 1,
          },
          {
            title: "Fostering Inclusion",
            content: "Inclusion means creating an environment where everyone feels valued and respected. We actively encourage diverse perspectives and strive to make our workplace accessible to all.",
            order: 2,
          }
        ]
      }
    }
  });

  // 6. Quizzes
  // Project 1
  const quiz1 = await prisma.quiz.create({
    data: {
      projectId: project1.id,
      title: "Safety & Compliance Check",
      description: "Test your knowledge on workplace safety and company policies.",
      isPublished: true,
      questions: {
        create: [
          {
            type: QuestionType.MULTIPLE_CHOICE,
            text: "What should you do in case of a fire alarm?",
            options: {
              create: [
                { text: "Use the stairs and evacuate immediately", isCorrect: true },
                { text: "Use the elevator to save time", isCorrect: false },
                { text: "Stay at your desk and wait for instructions", isCorrect: false },
                { text: "Call your manager for advice", isCorrect: false },
              ],
            },
          },
          {
            type: QuestionType.TRUE_FALSE,
            text: "You should always know where the nearest emergency exit is.",
            options: {
              create: [
                { text: "True", isCorrect: true },
                { text: "False", isCorrect: false },
              ],
            },
          },
          {
            type: QuestionType.SINGLE_CHOICE,
            text: "Where are the first aid kits located?",
            options: {
              create: [
                { text: "In the server room", isCorrect: false },
                { text: "In every break room", isCorrect: true },
                { text: "Only at the reception desk", isCorrect: false },
              ]
            }
          },
          {
            type: QuestionType.TRUE_FALSE,
            text: "It is acceptable to share your system password with IT support.",
            options: {
              create: [
                { text: "True", isCorrect: false },
                { text: "False", isCorrect: true },
              ]
            }
          }
        ],
      },
    },
  });

  // Project 2
  const quiz2 = await prisma.quiz.create({
    data: {
      projectId: project2.id,
      title: "Engineering Onboarding Quiz",
      description: "Verify your understanding of our engineering standards and practices.",
      isPublished: true,
      questions: {
        create: [
          {
            type: QuestionType.TRUE_FALSE,
            text: "You can push code directly to the `main` branch.",
            options: {
              create: [
                { text: "True", isCorrect: false },
                { text: "False", isCorrect: true },
              ]
            }
          },
          {
            type: QuestionType.MULTIPLE_CHOICE,
            text: "Which of the following are good practices for Pull Requests? (Select all that apply)",
            options: {
              create: [
                { text: "Keeping them small and focused", isCorrect: true },
                { text: "Adding clear descriptions and context", isCorrect: true },
                { text: "Including 10,000 lines of code changes", isCorrect: false },
                { text: "Waiting until Friday evening to request a review", isCorrect: false },
              ]
            }
          },
          {
            type: QuestionType.SINGLE_CHOICE,
            text: "What is the primary defense against SQL injection?",
            options: {
              create: [
                { text: "Encrypting the database", isCorrect: false },
                { text: "Using parameterized queries", isCorrect: true },
                { text: "Hiding the database IP address", isCorrect: false },
              ]
            }
          }
        ]
      }
    }
  });

  // 6b. Link trainings to their related quizzes
  await prisma.training.update({
    where: { id: training1.id },
    data: { relatedQuizIds: quiz1.id },
  });
  await prisma.training.update({
    where: { id: training3.id },
    data: { relatedQuizIds: quiz2.id },
  });
  // training4 (Secure Coding) also links to engineering quiz
  await prisma.training.update({
    where: { id: training4.id },
    data: { relatedQuizIds: quiz2.id },
  });


  // 7. Guides
  // Project 1
  await prisma.guide.create({
    data: {
      projectId: project1.id,
      title: "Employee Handbook 2026",
      description: "A comprehensive guide to company policies, benefits, and culture.",
      content: "# Welcome to Acme Corp\n\nWelcome to the team! This handbook is designed to help you understand our company culture, policies, and the benefits available to you.\n\n## Working Hours\nOur core working hours are 9:00 AM to 5:00 PM in your local time zone. We offer flexible schedules, so please coordinate with your manager if you need adjustments.\n\n## Paid Time Off (PTO)\nWe believe in work-life balance. All full-time employees receive 20 days of paid time off per year, in addition to public holidays.\n\n## Health Insurance\nComprehensive health, dental, and vision insurance plans are provided. Please refer to the HR portal for enrollment details.\n\n## Professional Development\nWe offer an annual stipend of $1,000 for courses, conferences, or books related to your career growth.",
      isPublished: true,
    },
  });

  await prisma.guide.create({
    data: {
      projectId: project1.id,
      title: "Remote Work Setup Guide",
      description: "How to set up your home office for success.",
      content: "# Remote Work Setup\n\nWorking from home effectively requires a good setup.\n\n## Equipment\nYou are eligible for a $500 stipend to purchase a desk, chair, or monitor. Submit your receipts through the expense portal.\n\n## Communication\nWe use Slack for instant messaging and Zoom for video calls. Make sure you have both installed and are logged in with your company credentials.\n\n## Best Practices\n- **Dedicated Workspace**: Create a specific area in your home just for work.\n- **Breaks**: Take regular breaks to stretch and rest your eyes.\n- **Over-communication**: When working remotely, it's better to over-communicate than under-communicate.",
      isPublished: true,
    }
  });

  // Project 2
  await prisma.guide.create({
    data: {
      projectId: project2.id,
      title: "Frontend Architecture & Standards",
      description: "Guidelines for developing React applications in our organization.",
      content: "# Frontend Standards\n\nWe use React with TypeScript for all new frontend projects.\n\n## Styling\nWe prefer using Tailwind CSS for styling. Avoid writing custom CSS unless absolutely necessary. This ensures consistency and rapid development.\n\n## State Management\nFor global state, we use Zustand. Keep state as local as possible. Only elevate state when multiple components need access to it.\n\n## Component Structure\nOrganize components by feature rather than type. A feature folder should contain its components, hooks, and utilities. For example:\n\n```\nsrc/\n  features/\n    authentication/\n      components/\n      hooks/\n      api.ts\n```",
      isPublished: true,
    }
  });
  
  await prisma.guide.create({
    data: {
      projectId: project2.id,
      title: "API Design Guidelines",
      description: "How to design RESTful APIs for our backend services.",
      content: "# API Design\n\nOur backend APIs should follow RESTful principles.\n\n## Endpoints\n- Use nouns, not verbs (e.g., `/users` instead of `/getUsers`).\n- Use plural nouns for collections.\n- Use proper HTTP methods (GET, POST, PUT, DELETE).\n\n## Status Codes\n- **200 OK**: Request was successful.\n- **201 Created**: Resource was created successfully.\n- **400 Bad Request**: The request was invalid.\n- **401 Unauthorized**: Authentication is required.\n- **403 Forbidden**: User does not have permission.\n- **404 Not Found**: Resource does not exist.\n- **500 Internal Server Error**: Something went wrong on our end.\n\n## Pagination\nAlways implement pagination for endpoints returning collections. We standardly use offset-based pagination (`limit` and `offset` query parameters).",
      isPublished: true,
    }
  });
  
  // Project 3
  await prisma.guide.create({
    data: {
      projectId: project3.id,
      title: "Sales Playbook Q3",
      description: "The ultimate guide to closing deals in the current quarter.",
      content: "# Sales Playbook\n\n## The Pitch\nStart with the problem our customer is facing. Explain how our product solves that problem uniquely and cost-effectively. Focus on value, not just features.\n\n## Handling Objections\nWhen a customer raises a concern about price, emphasize the ROI and long-term value. If they mention a competitor, highlight our unique features and superior customer support. Never speak poorly of competitors; instead, pivot to our strengths.\n\n## Closing\nAlways establish next steps before ending a call. Summarize the key points discussed and ask for the commitment.",
      isPublished: true,
    }
  });

  console.log("Seed completed successfully! Enjoy the fresh data.");
}

main()
  .catch((e) => {
    console.error(e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
