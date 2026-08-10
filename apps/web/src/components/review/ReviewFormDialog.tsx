import { FormEvent, useState } from 'react';
import { Dialog, Button, Field, Textarea, Select } from '../ui/index';

export interface ReviewFormDialogProps {
  open: boolean;
  title: string;
  mode: 'create' | 'edit';
  initialRating?: number;
  initialComment?: string;
  busy: boolean;
  onSubmit: (input: { rating: number; comment: string }) => void;
  onClose: () => void;
}

const RATING_OPTIONS = Array.from({ length: 5 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} star${i === 0 ? '' : 's'}`,
}));

function reviewErrorOf(e: unknown): string {
  const err = e as { response?: { data?: { error?: { message?: string } } } };
  return err?.response?.data?.error?.message ?? 'Could not save your review.';
}

export function ReviewFormDialog({
  open,
  title,
  mode,
  initialRating = 5,
  initialComment = '',
  busy,
  onSubmit,
  onClose,
}: ReviewFormDialogProps) {
  const [rating, setRating] = useState<number>(initialRating);
  const [comment, setComment] = useState<string>(initialComment);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = comment.trim();
    if (trimmed.length < 10) {
      setError('Your comment must be at least 10 characters.');
      return;
    }
    onSubmit({ rating, comment: trimmed });
  }

  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Rating" htmlFor="review-rating">
          <Select
            id="review-rating"
            value={String(rating)}
            onChange={(e) => setRating(Number(e.target.value))}
          >
            {RATING_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Comment"
          htmlFor="review-comment"
          error={error ?? undefined}
        >
          <Textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Share what it was like working with this artisan..."
          />
        </Field>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving...' : mode === 'create' ? 'Submit review' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export { reviewErrorOf };