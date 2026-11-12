"use client";

import { createContext, useContext, useEffect, useState } from "react";

// The tracker list is shared between /tracker and /tracker/add. There's no
// database yet, so it's saved to localStorage so new items survive a reload.
const TrackerContext = createContext(null);
const STORAGE_KEY = "jobdawg-opportunities";

// starting items shown before the user adds their own
const initialOpportunities = [
  {
    id: 1,
    title: "Software Engineering Intern",
    organization: "Athens Tech Lab",
    type: "Internship",
    location: "Athens, GA",
    deadline: "Oct 31",
    status: "Applied",
  },
  {
    id: 2,
    title: "Frontend Developer",
    organization: "Campus Connect",
    type: "Job",
    location: "Remote",
    deadline: "Nov 12",
    status: "Interested",
  },
  {
    id: 3,
    title: "Volunteer Tutor",
    organization: "Athens-Clarke County Library",
    type: "Volunteer",
    location: "Athens, GA",
    deadline: "Nov 20",
    status: "Interviewing",
  },
];

// turns "2026-10-30" from the date input into "Oct 30"
function formatDeadline(date) {
  if (!date) return "—";
  return new Date(`${date}T00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

// trackerProvider wraps the app
export function TrackerProvider({ children }) {
  const [opportunities, setOpportunities] = useState(initialOpportunities);
  const [loaded, setLoaded] = useState(false);

  // on mount, load any saved opportunities
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setOpportunities(JSON.parse(saved));
    } catch {
      // ignore bad saved data and keep the starting items
    }
    setLoaded(true);
  }, []);

  // save whenever the list changes (after the first load)
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(opportunities));
  }, [opportunities, loaded]);

  // add a new opportunity from the add form to the top of the list
  function addOpportunity(item) {
    const newOpportunity = {
      id: Date.now(),
      title: item.title,
      organization: item.organization,
      type: item.type,
      location: item.location || "—",
      deadline: formatDeadline(item.deadline),
      status: "Interested",
    };
    setOpportunities((current) => [newOpportunity, ...current]);
  }

  // provide the opportunities list and the add function
  return (
    <TrackerContext.Provider value={{ opportunities, addOpportunity }}>
      {children}
    </TrackerContext.Provider>
  );
}

// Usage in any client component
export function useTracker() {
  return useContext(TrackerContext);
}
