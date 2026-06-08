/* eslint-disable react/only-export-components */
import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { guideDetailLoader, trainingDetailLoader } from "@/lib/loaders/content-loaders";
import { ProtectedRoute } from "@/shared/components/ProtectedRoute";

// Lazy load feature pages
const GuidesPage = lazy(() => import("@/features/guides/GuidesPage"));
const GuideDetailPage = lazy(() => import("@/features/guides/GuideDetailPage"));
const TrainingPage = lazy(() => import("@/features/trainings/TrainingPage"));
const TrainingDetailPage = lazy(() => import("@/features/trainings/TrainingDetailPage"));
const QuizzesPage = lazy(() => import("@/features/quizzes/QuizzesPage"));
const QuizDetailPage = lazy(() => import("@/features/quizzes/QuizDetailPage"));
const QuizTakingPage = lazy(() => import("@/features/quizzes/QuizTakingPage"));
const QuizResultPage = lazy(() => import("@/features/quizzes/QuizResultPage"));
const SearchResultsPage = lazy(() => import("@/features/search/SearchResultsPage"));
const HomePage = lazy(() => import("@/features/home/HomePage"));
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const ProjectSelectionPage = lazy(() => import("@/features/projects/ProjectSelectionPage"));
const DashboardPage = lazy(() => import("@/features/dashboard/DashboardPage"));

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <HomePage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/search",
    element: <SearchResultsPage />,
  },
  {
    path: "/select-project",
    element: <ProjectSelectionPage />,
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        path: "dashboard",
        element: <DashboardPage />,
      },
    ],
  },
  {
    path: "/guides",
    element: <ProtectedRoute requireProject />,
    children: [
      {
        index: true,
        element: <GuidesPage />,
      },
      {
        path: ":unique_key",
        element: <GuideDetailPage />,
        loader: guideDetailLoader,
      },
    ],
  },
  {
    path: "/trainings",
    element: <ProtectedRoute requireProject />,
    children: [
      {
        index: true,
        element: <TrainingPage />,
      },
      {
        path: ":unique_key",
        element: <TrainingDetailPage />,
        loader: trainingDetailLoader,
      },
    ],
  },
  {
    path: "/quizzes",
    element: <ProtectedRoute requireProject />,
    children: [
      {
        index: true,
        element: <QuizzesPage />,
      },
      {
        path: ":unique_key",
        children: [
          {
            index: true,
            element: <QuizDetailPage />,
          },
          {
            path: "take",
            element: <QuizTakingPage />,
          },
          {
            path: "result",
            element: <QuizResultPage />,
          },
        ],
      },
    ],
  },
];
