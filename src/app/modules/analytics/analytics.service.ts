import httpStatus from "http-status";
import { BookingStatus, PaymentStatus, Role } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

const monthLabels = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const createMonthlyCounts = (records: { createdAt: Date }[], year: number) => {
  const counts = Array.from({ length: 12 }, () => 0);

  for (const record of records) {
    const date = record.createdAt;
    if (date.getUTCFullYear() === year) {
      counts[date.getUTCMonth()] += 1;
    }
  }

  return monthLabels.map((month, index) => ({
    month,
    count: counts[index],
  }));
};

const createMonthlyAmounts = (
  records: { amount: number; paidAt: Date | null }[],
  year: number,
) => {
  const amounts = Array.from({ length: 12 }, () => 0);

  for (const record of records) {
    if (record.paidAt && record.paidAt.getUTCFullYear() === year) {
      amounts[record.paidAt.getUTCMonth()] += record.amount;
    }
  }

  return monthLabels.map((month, index) => ({
    month,
    amount: amounts[index],
  }));
};

const getBookingCounts = (
  groupedCounts: { status: BookingStatus; _count: { _all: number } }[],
) => {
  const counts = new Map(groupedCounts.map(({ status, _count }) => [status, _count._all]));
  return {
    total: groupedCounts.reduce((total, { _count }) => total + _count._all, 0),
    pending: counts.get(BookingStatus.PENDING) ?? 0,
    paid: counts.get(BookingStatus.PAID) ?? 0,
    confirmed: counts.get(BookingStatus.CONFIRMED) ?? 0,
    completed: counts.get(BookingStatus.COMPLETED) ?? 0,
    cancelled: counts.get(BookingStatus.CANCELLED) ?? 0,
    expired: counts.get(BookingStatus.EXPIRED) ?? 0,
  };
};

const getDashboardReport = async (userId: string, role: Role) => {
  const year = new Date().getFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  if (role === Role.ADMIN) {
    const [
      totalUsers,
      totalTurfs,
      groupedBookings,
      revenue,
      yearlyBookings,
      yearlyPayments,
      yearlyUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.turf.count(),
      prisma.booking.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS },
        _sum: { amount: true },
      }),
      prisma.booking.findMany({
        where: { createdAt: { gte: yearStart, lt: nextYearStart } },
        select: { createdAt: true },
      }),
      prisma.payment.findMany({
        where: {
          status: PaymentStatus.SUCCESS,
          paidAt: { gte: yearStart, lt: nextYearStart },
        },
        select: { amount: true, paidAt: true },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: yearStart, lt: nextYearStart } },
        select: { createdAt: true },
      }),
    ]);

    const bookings = getBookingCounts(groupedBookings);

    return {
      role,
      year,
      summary: {
        totalUsers,
        totalTurfs,
        totalBookings: bookings.total,
        totalRevenue: revenue._sum.amount ?? 0,
      },
      charts: {
        monthlyBookings: createMonthlyCounts(yearlyBookings, year),
        monthlyRevenue: createMonthlyAmounts(yearlyPayments, year),
        monthlyRegistrations: createMonthlyCounts(yearlyUsers, year),
      },
    };
  }

  if (role === Role.OWNER) {
    const turfScope = { turf: { ownerId: userId } };
    const [
      activeTurfs,
      groupedBookings,
      revenue,
      yearlyBookings,
      yearlyPayments,
    ] = await Promise.all([
      prisma.turf.count({ where: { ownerId: userId, isActive: true } }),
      prisma.booking.groupBy({
        by: ["status"],
        where: turfScope,
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS, booking: turfScope },
        _sum: { amount: true },
      }),
      prisma.booking.findMany({
        where: { ...turfScope, createdAt: { gte: yearStart, lt: nextYearStart } },
        select: { createdAt: true },
      }),
      prisma.payment.findMany({
        where: {
          status: PaymentStatus.SUCCESS,
          booking: turfScope,
          paidAt: { gte: yearStart, lt: nextYearStart },
        },
        select: { amount: true, paidAt: true },
      }),
    ]);
    const bookings = getBookingCounts(groupedBookings);

    return {
      role,
      year,
      summary: {
        activeTurfs,
        totalBookings: bookings.total,
        completedBookings: bookings.completed,
        totalRevenue: revenue._sum.amount ?? 0,
      },
      charts: {
        monthlyBookings: createMonthlyCounts(yearlyBookings, year),
        monthlyRevenue: createMonthlyAmounts(yearlyPayments, year),
      },
    };
  }

  if (role === Role.PLAYER) {
    const playerScope = { playerId: userId };
    const [groupedBookings, spent, yearlyBookings, yearlyPayments] = await Promise.all([
      prisma.booking.groupBy({
        by: ["status"],
        where: playerScope,
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS, booking: playerScope },
        _sum: { amount: true },
      }),
      prisma.booking.findMany({
        where: { ...playerScope, createdAt: { gte: yearStart, lt: nextYearStart } },
        select: { createdAt: true },
      }),
      prisma.payment.findMany({
        where: {
          status: PaymentStatus.SUCCESS,
          booking: playerScope,
          paidAt: { gte: yearStart, lt: nextYearStart },
        },
        select: { amount: true, paidAt: true },
      }),
    ]);
    const bookings = getBookingCounts(groupedBookings);

    return {
      role,
      year,
      summary: {
        totalBookings: bookings.total,
        confirmedBookings: bookings.confirmed,
        completedBookings: bookings.completed,
        totalSpent: spent._sum.amount ?? 0,
      },
      charts: {
        monthlyBookings: createMonthlyCounts(yearlyBookings, year),
        monthlySpending: createMonthlyAmounts(yearlyPayments, year),
      },
    };
  }

  throw new AppError(httpStatus.FORBIDDEN, "Analytics are not available for this role");
};

export const analyticsServices = { getDashboardReport };
