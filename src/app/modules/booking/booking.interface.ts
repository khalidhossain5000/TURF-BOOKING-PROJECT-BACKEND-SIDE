export interface ICreateBookingPayload {
  turfId: string;
  date: string; // "YYYY-MM-DD"
  startHour: number;
  endHour: number;
}