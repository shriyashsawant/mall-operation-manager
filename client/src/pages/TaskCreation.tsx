import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, ListPlus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

const taskSchema = z.object({
  taskListId: z.string().min(1, "Task list is required"),
  storeId: z.string().min(1, "Store is required"),
  title: z.string().min(1, "Task title is required"),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]),
  weightedScore: z.string().min(1, "Score is required"),
  requiresBeforeAfterPhotos: z.boolean().optional().default(false),
  timeLimit: z.string().min(1, "Time limit is required"),
  dueAt: z.string().min(1, "Due date is required"),
});

type TaskFormData = z.infer<typeof taskSchema>;

export default function TaskCreation() {
  const { user } = useAuth();
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const [selectedStore, setSelectedStore] = useState<string>("");

  // Fetch stores
  const { data: stores = [] } = trpc.stores.list.useQuery();

  // Fetch task lists
  const { data: taskLists = [] } = trpc.taskLists.listByStore.useQuery(
    { storeId: parseInt(selectedStore || "0") },
    { enabled: !!selectedStore }
  );

  // Create task mutation
  const createTaskMutation = trpc.tasks.create.useMutation({
    onSuccess: () => {
      toast.success("Task created successfully");
      setShowCreateDialog(false);
      reset();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create task");
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<any>({
    resolver: zodResolver(taskSchema),
  });

  const onSubmit = (data: any) => {
    const timeLimit = parseInt(data.timeLimit, 10);
    const score = parseInt(data.weightedScore, 10);
    const dueDate = new Date(data.dueAt);

    if (isNaN(timeLimit) || timeLimit < 1) {
      toast.error("Time limit must be at least 1 minute");
      return;
    }

    if (isNaN(score) || score < 1) {
      toast.error("Score must be at least 1");
      return;
    }

    createTaskMutation.mutate({
      taskListId: parseInt(data.taskListId, 10),
      storeId: parseInt(selectedStore, 10),
      title: data.title,
      description: data.description,
      priority: data.priority,
      weightedScore: score,
      requiresBeforeAfterPhotos: data.requiresBeforeAfterPhotos || false,
      timeLimit,
      dueAt: dueDate,
    });
  };

  if (!user || (user.role !== "manager" && user.role !== "admin")) {
    return <div>Access denied</div>;
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Task Management</h1>
            <p className="text-muted-foreground mt-1">Create and assign tasks to supervisors</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Create Task
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Task</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit((data: any) => onSubmit(data))} className="space-y-4">
                {/* Store Selection */}
                <div>
                  <Label htmlFor="storeId">Store *</Label>
                  <Select
                    value={selectedStore}
                    onValueChange={(value) => {
                      setSelectedStore(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a store" />
                    </SelectTrigger>
                    <SelectContent>
                      {stores.map((store) => (
                        <SelectItem key={store.id} value={store.id.toString()}>
                          {store.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" {...register("storeId", { value: selectedStore })} />
                  {errors.storeId && <p className="text-sm text-red-500 mt-1">{(errors.storeId as any)?.message}</p>}
                </div>

                {/* Task List Selection */}
                {selectedStore && (
                  <div>
                    <Label htmlFor="taskListId">Task List *</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a task list" />
                      </SelectTrigger>
                      <SelectContent>
                        {taskLists.map((list: any) => (
                          <SelectItem key={list.id} value={list.id.toString()}>
                            {list.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <input type="hidden" {...register("taskListId")} />
                    {errors.taskListId && <p className="text-sm text-red-500 mt-1">{(errors.taskListId as any)?.message}</p>}
                  </div>
                )}

                {/* Task Title */}
                <div>
                  <Label htmlFor="title">Task Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Floor Cleaning"
                    {...register("title")}
                  />
                  {errors.title && <p className="text-sm text-red-500 mt-1">{(errors.title as any)?.message}</p>}
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Detailed task instructions..."
                    {...register("description")}
                  />
                </div>

                {/* Priority & Score */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="priority">Priority *</Label>
                    <Select defaultValue="medium">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                    <input type="hidden" {...register("priority", { value: "medium" })} />
                  </div>
                  <div>
                    <Label htmlFor="weightedScore">Weighted Score *</Label>
                    <Input
                      id="weightedScore"
                      type="number"
                      placeholder="e.g., 10"
                      {...register("weightedScore")}
                    />
                    {errors.weightedScore && (
                      <p className="text-sm text-red-500 mt-1">{(errors.weightedScore as any)?.message}</p>
                    )}
                  </div>
                </div>

                {/* Time Limit & Due Date */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="timeLimit">Time Limit (minutes) *</Label>
                    <Input
                      id="timeLimit"
                      type="number"
                      placeholder="e.g., 30"
                      {...register("timeLimit")}
                    />
                    {errors.timeLimit && <p className="text-sm text-red-500 mt-1">{(errors.timeLimit as any)?.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="dueAt">Due Date & Time *</Label>
                    <Input
                      id="dueAt"
                      type="datetime-local"
                      {...register("dueAt")}
                    />
                    {errors.dueAt && <p className="text-sm text-red-500 mt-1">{(errors.dueAt as any)?.message}</p>}
                  </div>
                </div>

                {/* Before/After Photos */}
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="beforeAfter"
                    {...register("requiresBeforeAfterPhotos", { value: false })}
                  />
                  <Label htmlFor="beforeAfter" className="font-normal cursor-pointer">
                    Require before/after photos for this task
                  </Label>
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createTaskMutation.isPending}
                  >
                    {createTaskMutation.isPending ? "Creating..." : "Create Task"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Task Lists Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Task Lists</h2>
          <Card>
            <CardHeader>
              <CardTitle>Create Task Lists</CardTitle>
              <CardDescription>Organize tasks by store and date</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="gap-2">
                <ListPlus className="w-4 h-4" />
                New Task List
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
