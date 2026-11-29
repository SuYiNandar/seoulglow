export type Review = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  source?: "demo" | "database";
  canEdit?: boolean;
  isHidden?: boolean;
  updatedAt?: string;
};

export type Validation<T> = { data: T[]; invalid: boolean };

export type ReviewChanges = Pick<Review, "rating" | "comment">;
