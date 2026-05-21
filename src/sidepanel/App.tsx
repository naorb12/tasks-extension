import { useEffect, useRef, useState, useCallback } from "react";
import { signIn, signOut, getToken, silentRefresh, storeEmail } from "../auth/auth";
import { getTaskLists, getTasks, createTask, completeTask } from "../api/tasks";
import type { Task, TaskList } from "../types/tasks";
import LoginScreen from "./components/LoginScreen";
import Header from "./components/Header";
import TaskListDropdown from "./components/TaskListDropdown";
import AddTaskInput from "./components/AddTaskInput";
import TaskItem from "./components/TaskItem";

const POLL_INTERVAL_MS = 20 * 1000;

type AuthState = "loading" | "unauthenticated" | "authenticated";

export default function App() {
  const [authState, setAuthState] = useState<AuthState>("loading");
  const [loginLoading, setLoginLoading] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [taskLists, setTaskLists] = useState<TaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [initialLoading, setInitialLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedListIdRef = useRef(selectedListId);
  selectedListIdRef.current = selectedListId;

  useEffect(() => {
    getToken()
      .then(() => setAuthState("authenticated"))
      .catch(() => setAuthState("unauthenticated"));
  }, []);

  async function fetchUserEmail(token: string) {
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { email?: string };
      if (data.email) {
        setUserEmail(data.email);
        await storeEmail(data.email);
      }
    } catch {
      // non-critical, ignore
    }
  }

  const refreshTasks = useCallback(async (listId: string) => {
    try {
      const token = await getToken();
      const items = await getTasks(token, listId);
      setTasks(items);
    } catch (e) {
      if (e instanceof Error && e.message?.includes("No token")) handleLogout();
    }
  }, []);

  const loadTaskLists = useCallback(async () => {
    try {
      const token = await getToken();
      const lists = await getTaskLists(token);
      setTaskLists(lists);
      if (lists.length > 0) setSelectedListId(lists[0].id);
    } catch (e) {
      handleApiError(e);
    }
  }, []);

  useEffect(() => {
    if (authState !== "authenticated") return;
    getToken().then((token) => {
      fetchUserEmail(token);
      loadTaskLists();
    });
  }, [authState, loadTaskLists]);

  // Initial load — shows spinner
  useEffect(() => {
    if (!selectedListId) return;
    setInitialLoading(true);
    refreshTasks(selectedListId).finally(() => setInitialLoading(false));
  }, [selectedListId, refreshTasks]);

  // Poll every 20 seconds — silent
  useEffect(() => {
    if (!selectedListId) return;
    const id = setInterval(() => {
      if (selectedListIdRef.current) refreshTasks(selectedListIdRef.current);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [selectedListId, refreshTasks]);

  // Refresh when panel becomes visible
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible" && selectedListIdRef.current) {
        refreshTasks(selectedListIdRef.current);
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refreshTasks]);

  async function handleApiError(e: unknown) {
    if (
      e instanceof Error &&
      (e.message?.includes("UNAUTHORIZED") || e.message?.includes("No token"))
    ) {
      try {
        await silentRefresh();
      } catch {
        handleLogout();
      }
    } else {
      setError("Something went wrong. Please try again.");
    }
  }

  async function handleLogin() {
    setLoginLoading(true);
    setError(null);
    try {
      const token = await signIn();
      await fetchUserEmail(token);
      setAuthState("authenticated");
    } catch {
      setError("Sign in failed. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }


  async function handleLogout() {
    await signOut();
    setUserEmail(null);
    setTaskLists([]);
    setTasks([]);
    setSelectedListId("");
    setError(null);
    setAuthState("unauthenticated");
  }

  async function handleAddTask(title: string) {
    if (!selectedListId) return;
    const tempId = `temp-${Date.now()}`;
    const tempTask: Task = {
      id: tempId,
      title,
      status: "needsAction",
      subtasks: [],
    };
    setTasks((prev) => [...prev, tempTask]);
    try {
      const token = await getToken();
      await createTask(token, selectedListId, title);
      await refreshTasks(selectedListId);
    } catch (e) {
      setTasks((prev) => prev.filter((t) => t.id !== tempId));
      handleApiError(e);
    }
  }

  async function handleCompleteTask(taskId: string) {
    if (!selectedListId) return;
    const snapshot = tasks;
    setTasks((prev) =>
      prev
        .filter((t) => t.id !== taskId)
        .map((t) => ({
          ...t,
          subtasks: t.subtasks?.filter((s) => s.id !== taskId),
        })),
    );
    try {
      const token = await getToken();
      await completeTask(token, selectedListId, taskId);
    } catch (e) {
      setTasks(snapshot);
      handleApiError(e);
    }
  }

  if (authState === "loading") {
    return (
      <div className="spinner-wrapper">
        <div className="spinner" />
      </div>
    );
  }

  if (authState === "unauthenticated") {
    return <LoginScreen onLogin={handleLogin} loading={loginLoading} />;
  }

  return (
    <div className="panel">
      <Header onLogout={handleLogout} email={userEmail} />
      {error && (
        <div className="error-banner" onClick={() => setError(null)}>
          {error}
        </div>
      )}
      {taskLists.length > 0 && (
        <TaskListDropdown
          lists={taskLists}
          selectedId={selectedListId}
          onChange={(id) => setSelectedListId(id)}
        />
      )}
      <AddTaskInput onAdd={handleAddTask} />
      <div className="task-list">
        {initialLoading ? (
          <div className="spinner-wrapper">
            <div className="spinner" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#dadce0">
              <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 14l-5-5 1.41-1.41L12 14.17l7.59-7.59L21 8l-9 9z" />
            </svg>
            <span>No tasks</span>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onComplete={handleCompleteTask}
            />
          ))
        )}
      </div>
    </div>
  );
}
