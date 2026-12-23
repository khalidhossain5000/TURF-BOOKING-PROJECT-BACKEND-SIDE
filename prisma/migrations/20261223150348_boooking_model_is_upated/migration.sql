/*
  Warnings:

  - You are about to drop the column `duration` on the `bookings` table. All the data in the column will be lost.
  - Added the required column `endHour` to the `bookings` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "bookings" DROP COLUMN "duration",
ADD COLUMN     "endHour" INTEGER NOT NULL;
