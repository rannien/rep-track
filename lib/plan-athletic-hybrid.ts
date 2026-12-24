// A name shared with lib/plan-dumbbell-hybrid.ts shares its history, PRs and "last time".

import type { PlanDay } from "./workouts";

export const athleticHybridDays: PlanDay[] = [
  {
    id: "day-power-a",
    label: "Power A",
    title: "Jump · Press · Row",
    focus: "Legs, Chest, Back & Shoulders",
    exercises: [
      {
        name: "Box Jumps",
        sets: 4,
        reps: 4,
      },
      {
        name: "Walking Lunges",
        sets: 3,
        reps: 10,
      },
      {
        name: "Flat Dumbbell Press",
        sets: 4,
        reps: 8,
      },
      {
        name: "Chest-Supported T-Bar Row",
        sets: 4,
        reps: 10,
      },
      {
        name: "Seated Arnold Press",
        sets: 3,
        reps: 10,
      },
      {
        name: "Overhead Triceps Extension",
        sets: 3,
        reps: 12,
      },
      {
        name: "Machine Lateral Raise",
        sets: 3,
        reps: 12,
      },
    ],
  },
  {
    id: "day-power-b",
    label: "Power B",
    title: "Jump · Hinge · Pull",
    focus: "Legs, Back, Chest & Arms",
    exercises: [
      {
        name: "Broad Jumps",
        sets: 4,
        reps: 4,
      },
      {
        name: "Trap Bar Deadlift",
        sets: 3,
        reps: 5,
      },
      {
        name: "Chest Dip (body weight)",
        sets: 3,
        reps: 10,
      },
      {
        name: "Neutral-Grip Pull-Up",
        sets: 4,
        reps: 10,
      },
      {
        name: "Dumbbell Pullover",
        sets: 4,
        reps: 10,
      },
      {
        name: "Hammer Curls",
        sets: 3,
        reps: 12,
      },
      {
        name: "Seated Hamstring Curl",
        sets: 3,
        reps: 12,
      },
    ],
  },
];
