import type { SportType } from "../../../generated/prisma/enums";

// Data needed to create a turf
export interface ICreateTurfPayload {
  name: string;
  city: string;
  area: string;
  address: string;
  description?: string;
  sportTypes: SportType[];
  pricePerHour: number;
  openHour: number;
  closeHour: number;
}

// Data for updating a turf: any field can be skipped
export type IUpdateTurfPayload = Partial<ICreateTurfPayload>;