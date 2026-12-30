import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/** A host button that asks for confirmation first */
export default function HostAction({
  label,
  question,
  detail,
  className = "small-button",
  onConfirm,
}: {
  label: string;
  question: string;
  detail: string;
  className?: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger className={className}>{label}</AlertDialogTrigger>
      <AlertDialogContent className="panel bg-card gap-6 rounded-3xl border-0 p-6 sm:p-8">
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle className="text-title text-2xl font-extrabold tracking-tight">
            {question}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            {detail}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-4 sm:gap-3">
          <AlertDialogPrimitive.Cancel className="quiet">
            Cancel
          </AlertDialogPrimitive.Cancel>
          <AlertDialogPrimitive.Action onClick={onConfirm} className="cta">
            {label}
          </AlertDialogPrimitive.Action>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
