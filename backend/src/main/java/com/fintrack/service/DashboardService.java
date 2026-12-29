package com.fintrack.service;

import com.fintrack.dto.DashboardResponse;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.enums.JobStatus;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.enums.TransactionType;
import com.fintrack.repository.ReconciliationJobRepository;
import com.fintrack.repository.ReconciliationResultRepository;
import com.fintrack.repository.TransactionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.sql.Date;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Builds dashboard and reporting aggregates from the account's persisted data.
 */
@ApplicationScoped
public class DashboardService {

    private final ReconciliationJobRepository jobRepository;
    private final ReconciliationResultRepository resultRepository;
    private final TransactionRepository transactionRepository;

    @Inject
    public DashboardService(
            ReconciliationJobRepository jobRepository,
            ReconciliationResultRepository resultRepository,
            TransactionRepository transactionRepository) {
        this.jobRepository = jobRepository;
        this.resultRepository = resultRepository;
        this.transactionRepository = transactionRepository;
    }

    public DashboardResponse get(UUID ownerId, int days) {
        List<ReconciliationJob> jobs = jobRepository.findByOwnerId(ownerId);
        long totalTransactions = transactionRepository.countByOwnerId(ownerId);
        long matchedTransactions = jobs.stream()
                .filter(job -> job.getStatus() == JobStatus.COMPLETED)
                .mapToLong(job -> valueOrZero(job.getMatchedTransactions()))
                .sum();
        long discrepancies = jobs.stream()
                .filter(job -> job.getStatus() == JobStatus.COMPLETED)
                .mapToLong(job -> valueOrZero(job.getDiscrepancyCount()))
                .sum();
        long processingJobs = jobs.stream()
                .filter(job -> job.getStatus() == JobStatus.PROCESSING)
                .count();

        LocalDate today = LocalDate.now();
        LocalDate startDate = today.minusDays(days - 1L);
        List<DashboardResponse.ActivityPoint> activity =
                buildActivity(ownerId, startDate, today);
        Map<ReconciliationStatus, Long> counts =
                resultRepository.countStatusesByOwnerId(ownerId);
        List<DashboardResponse.MonthlyTrendPoint> trend =
                buildTrend(jobs, YearMonth.now());
        List<DashboardResponse.RecentRun> recentRuns = jobs.stream()
                .limit(8)
                .map(this::toRecentRun)
                .toList();

        LocalDateTime thisMonth = YearMonth.now().atDay(1).atStartOfDay();
        LocalDateTime nextMonth = YearMonth.now().plusMonths(1).atDay(1).atStartOfDay();
        LocalDateTime previousMonth = YearMonth.now().minusMonths(1).atDay(1).atStartOfDay();
        long thisMonthCount = transactionRepository.countCreatedBetween(
                ownerId, thisMonth, nextMonth);
        long previousMonthCount = transactionRepository.countCreatedBetween(
                ownerId, previousMonth, thisMonth);
        double monthChange = previousMonthCount == 0
                ? (thisMonthCount == 0 ? 0 : 100)
                : ((thisMonthCount - previousMonthCount) * 100.0) / previousMonthCount;
        long completedTotal = matchedTransactions + discrepancies;

        return new DashboardResponse(
                new DashboardResponse.Metrics(
                        totalTransactions,
                        matchedTransactions,
                        discrepancies,
                        jobs.size(),
                        processingJobs,
                        monthChange,
                        completedTotal == 0
                                ? 0
                                : (matchedTransactions * 100.0) / completedTotal,
                        completedTotal == 0
                                ? 0
                                : (discrepancies * 100.0) / completedTotal),
                activity,
                counts,
                trend,
                recentRuns);
    }

    private List<DashboardResponse.ActivityPoint> buildActivity(
            UUID ownerId, LocalDate startDate, LocalDate endDate) {
        Map<LocalDate, long[]> counts = new java.util.HashMap<>();
        for (Object[] row : transactionRepository.countActivityByTransactionDate(
                ownerId, startDate)) {
            LocalDate date = row[0] instanceof Date sqlDate
                    ? sqlDate.toLocalDate()
                    : (LocalDate) row[0];
            long[] day = counts.computeIfAbsent(date, ignored -> new long[2]);
            if (TransactionType.BANK.name().equals(row[1].toString())) {
                day[0] = ((Number) row[2]).longValue();
            } else if (TransactionType.INTERNAL.name().equals(row[1].toString())) {
                day[1] = ((Number) row[2]).longValue();
            }
        }
        List<DashboardResponse.ActivityPoint> activity =
                new ArrayList<>(Math.toIntExact(endDate.toEpochDay() - startDate.toEpochDay() + 1));
        for (LocalDate date = startDate; !date.isAfter(endDate); date = date.plusDays(1)) {
            long[] day = counts.getOrDefault(date, new long[2]);
            activity.add(new DashboardResponse.ActivityPoint(date, day[0], day[1]));
        }
        return List.copyOf(activity);
    }

    private List<DashboardResponse.MonthlyTrendPoint> buildTrend(
            List<ReconciliationJob> jobs, YearMonth currentMonth) {
        List<DashboardResponse.MonthlyTrendPoint> trend = new ArrayList<>();
        for (int index = 5; index >= 0; index--) {
            YearMonth month = currentMonth.minusMonths(index);
            List<ReconciliationJob> completed = jobs.stream()
                    .filter(job -> job.getStatus() == JobStatus.COMPLETED)
                    .filter(job -> job.getCompletedAt() != null
                            && YearMonth.from(job.getCompletedAt()).equals(month))
                    .toList();
            long matched = completed.stream()
                    .mapToLong(job -> valueOrZero(job.getMatchedTransactions()))
                    .sum();
            long volume = completed.stream()
                    .mapToLong(job -> valueOrZero(job.getTotalTransactions()))
                    .sum();
            trend.add(new DashboardResponse.MonthlyTrendPoint(
                    month.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    volume == 0 ? 0 : matched * 100.0 / volume,
                    volume));
        }
        return List.copyOf(trend);
    }

    private DashboardResponse.RecentRun toRecentRun(ReconciliationJob job) {
        Long duration = job.getStartedAt() == null || job.getCompletedAt() == null
                ? null
                : Math.max(0, Duration.between(job.getStartedAt(), job.getCompletedAt()).getSeconds());
        return new DashboardResponse.RecentRun(
                job.getId(),
                job.getJobName(),
                job.getBankFileName(),
                job.getInternalFileName(),
                job.getStatus(),
                valueOrZero(job.getTotalTransactions()),
                valueOrZero(job.getMatchedTransactions()),
                valueOrZero(job.getDiscrepancyCount()),
                job.getCreatedAt(),
                duration);
    }

    private int valueOrZero(Integer value) {
        return value == null ? 0 : value;
    }
}
