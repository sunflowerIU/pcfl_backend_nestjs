/*
  Warnings:

  - Added the required column `honorifics` to the `board_members` table without a default value. This is not possible if the table is not empty.
  - Added the required column `honorifics` to the `team_members` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "board_members" ADD COLUMN     "honorifics" VARCHAR(12) NOT NULL;

-- AlterTable
ALTER TABLE "team_members" ADD COLUMN     "honorifics" VARCHAR(12) NOT NULL;
