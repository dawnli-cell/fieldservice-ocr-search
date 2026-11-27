import { z } from "zod";

export const WorkOrderRequest = z.object({
  workOrderId: z.string().min(1),
  technicianId: z.string().min(1),
  dispatchStatus: z.enum(["dispatched", "in_progress", "complete"]),
  pdf: z.string().min(1),
  query: z.string().min(1)
});

export type WorkOrderRequest = z.infer<typeof WorkOrderRequest>;

export function searchableWorkOrder(input: WorkOrderRequest, extractedText: string) {
  return {
    id: input.workOrderId,
    technicianId: input.technicianId,
    dispatchStatus: input.dispatchStatus,
    text: extractedText,
    searchable: extractedText.trim().length > 0
  };
}

export function shouldFollowUp(status: WorkOrderRequest["dispatchStatus"], text: string): boolean {
  return status !== "complete" && text.trim().length === 0;
}
