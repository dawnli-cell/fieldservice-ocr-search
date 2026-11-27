import { WorkOrderRequest, searchableWorkOrder, shouldFollowUp } from "./fieldservice_workflow.ts";
import { indexAndSearch, ocrPdf } from "./fieldservice_infrai.ts";

const raw = process.argv[2];
if (!raw) throw new Error("Pass a JSON work order request as the first argument.");
const request = WorkOrderRequest.parse(JSON.parse(raw));
const text = await ocrPdf(request.pdf);
const workOrder = searchableWorkOrder(request, text);
const results = await indexAndSearch("fieldservice-work-orders", workOrder, request.query);
console.log(JSON.stringify({ workOrder, results, followUp: shouldFollowUp(request.dispatchStatus, text) }, null, 2));
