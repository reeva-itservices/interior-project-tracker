"use client";

import { useState, useCallback } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { reorderTask } from "@/lib/actions/tasks";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TASK_STATUS_CONFIG, TASK_PRIORITY_CONFIG } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { TaskFormDialog } from "./task-form-dialog";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, GripVertical } from "lucide-react";
import { toast } from "sonner";

interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  due_date?: string | null;
  sort_order: number;
  rooms?: { name: string } | null;
}

interface KanbanBoardProps {
  projectId: string;
  initialColumns: Record<string, Task[]>;
  rooms: { id: string; name: string }[];
}

const COLUMN_ORDER = ["backlog", "todo", "in_progress", "review", "done"];

export function KanbanBoard({
  projectId,
  initialColumns,
  rooms,
}: KanbanBoardProps) {
  const [columns, setColumns] = useState(initialColumns);

  const handleDragEnd = useCallback(
    async (result: DropResult) => {
      const { source, destination, draggableId } = result;

      if (!destination) return;
      if (
        source.droppableId === destination.droppableId &&
        source.index === destination.index
      )
        return;

      // Optimistic update
      const sourceCol = [...(columns[source.droppableId] ?? [])];
      const destCol =
        source.droppableId === destination.droppableId
          ? sourceCol
          : [...(columns[destination.droppableId] ?? [])];

      const [moved] = sourceCol.splice(source.index, 1);
      if (!moved) return;

      moved.status = destination.droppableId;
      destCol.splice(destination.index, 0, moved);

      const newColumns = {
        ...columns,
        [source.droppableId]: sourceCol,
        [destination.droppableId]: destCol,
      };
      setColumns(newColumns);

      // Persist
      const result2 = await reorderTask(
        draggableId,
        destination.droppableId,
        destination.index,
        projectId
      );

      if (result2?.error) {
        // Revert on error
        setColumns(initialColumns);
        toast.error("Failed to move task");
      }
    },
    [columns, initialColumns, projectId]
  );

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
        {COLUMN_ORDER.map((status) => {
          const config = TASK_STATUS_CONFIG[status as keyof typeof TASK_STATUS_CONFIG];
          const tasks = columns[status] ?? [];

          return (
            <div key={status} className="shrink-0 w-72">
              {/* Column Header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: config?.color ?? "#888" }}
                  />
                  <span className="font-medium text-sm">{config?.label ?? status}</span>
                  <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                    {tasks.length}
                  </span>
                </div>
                <TaskFormDialog
                  projectId={projectId}
                  rooms={rooms}
                  defaultStatus={status}
                >
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </TaskFormDialog>
              </div>

              {/* Droppable Column */}
              <Droppable droppableId={status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`min-h-[200px] space-y-2 rounded-lg p-2 transition-colors ${
                      snapshot.isDraggingOver
                        ? "bg-primary/5 border-2 border-dashed border-primary/20"
                        : "bg-muted/30"
                    }`}
                  >
                    {tasks.map((task, index) => (
                      <Draggable
                        key={task.id}
                        draggableId={task.id}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={`${
                              snapshot.isDragging ? "rotate-2 shadow-lg" : ""
                            }`}
                          >
                            <TaskCard
                              task={task}
                              dragHandleProps={provided.dragHandleProps as Record<string, unknown> | null}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}

// ─── Task Card ───────────────────────────────────────────────

function TaskCard({
  task,
  dragHandleProps,
}: {
  task: Task;
  dragHandleProps: Record<string, unknown> | null | undefined;
}) {
  const priorityConfig =
    TASK_PRIORITY_CONFIG[task.priority as keyof typeof TASK_PRIORITY_CONFIG];

  return (
    <Card className="p-3 cursor-default hover:border-primary/20 transition-colors">
      <div className="flex items-start gap-2">
        <div
          {...dragHandleProps}
          className="mt-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
        >
          <GripVertical className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <p className="text-sm font-medium line-clamp-2">{task.title}</p>
          {task.description && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {task.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0"
              style={{ color: priorityConfig?.color }}
            >
              {priorityConfig?.label ?? task.priority}
            </Badge>
            {task.rooms && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {(task.rooms as { name: string }).name}
              </Badge>
            )}
            {task.due_date && (
              <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {formatDate(task.due_date)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
