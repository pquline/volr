"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { submitDisruption } from "../actions/submitDisruption";
import { useCity } from "./city-toggle";

interface LineOption {
  value: string;
  label: string;
  order: number;
  type: string;
}

interface ApiLineData {
  name: string;
  order: number;
  type?: string;
}

interface StationOption {
  value: string;
  label: string;
}

interface TransportData {
  lines: LineOption[];
  stations: StationOption[];
  groupedLines: Record<string, LineOption[]>;
}

interface ReportADisruptionProps {
  onDisruptionSubmitted?: () => void;
}

export function SignalDisruptionForm({ onDisruptionSubmitted }: ReportADisruptionProps) {
  const t = useTranslations();
  const { city, isLoading: isCityLoading } = useCity();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isLoadingData, setIsLoadingData] = React.useState(false);
  const [options, setOptions] = React.useState<TransportData>({
    lines: [],
    stations: [],
    groupedLines: {},
  });
  const [formData, setFormData] = useState({
    lineName: '',
    station: '',
    isCustomLine: false,
    isCustomStation: false,
  });

  const formSchema = z.object({
    line: z.string().min(1, t("report.form.validation.line")),
    station: z.string().min(1, t("report.form.validation.stationOrStop")),
    comment: z.string().max(40, t("report.form.validation.comment")).optional(),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      line: "",
      station: "",
      comment: "",
    },
  });

  const loadTransportData = React.useCallback(async () => {
    if (!city) return;
    try {
      setIsLoadingData(true);

      // Clear existing options while loading
      setOptions({
        lines: [],
        stations: [],
        groupedLines: {},
      });

      // Fetch lines from API
      const linesResponse = await fetch(`/api/lines?city=${encodeURIComponent(city)}`);
      if (!linesResponse.ok) {
        throw new Error(`Failed to fetch lines: ${linesResponse.statusText}`);
      }
      const linesData = await linesResponse.json();

      // Filter out custom lines (those that don't have a type)
      const officialLines = linesData.filter((line: ApiLineData) => line.type);

      // Transform lines data to match our interface
      const lineOptions: LineOption[] = officialLines.map((line: ApiLineData) => ({
        value: line.name,
        label: line.name,
        order: line.order,
        type: line.type || 'bus'
      }));

      // Group lines by type
      const groupedLines = lineOptions.reduce((acc, line) => {
        const type = (line.type || 'bus').toUpperCase();
        if (!acc[type]) {
          acc[type] = [];
        }
        acc[type].push(line);
        return acc;
      }, {} as Record<string, LineOption[]>);

      // Sort lines within each group by order
      Object.keys(groupedLines).forEach(type => {
        groupedLines[type].sort((a, b) => a.order - b.order);
      });

      // Remove the Custom category if it exists
      delete groupedLines['CUSTOM'];

      // Don't fetch stations initially - only fetch when a line is selected
      setOptions({
        lines: lineOptions,
        stations: [], // Empty initially
        groupedLines
      });
    } catch (error) {
      logger.error('Error loading transport data', error);
      toast.error(t("errors.loadTransportData"));
    } finally {
      setIsLoadingData(false);
    }
  }, [city, t]);

  const loadStationsForLine = React.useCallback(async (lineName: string) => {
    if (!city || !lineName) {
      setOptions(prev => ({
        ...prev,
        stations: []
      }));
      return;
    }

    try {
      const stationsResponse = await fetch(`/api/stations?city=${encodeURIComponent(city)}&line=${encodeURIComponent(lineName)}`);
      if (!stationsResponse.ok) {
        throw new Error(`Failed to fetch stations: ${stationsResponse.statusText}`);
      }
      const stationsData = await stationsResponse.json();

      const stationOptions: StationOption[] = stationsData
        .sort((a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
        .map((station: string) => ({
          value: station,
          label: station
        }));

      setOptions(prev => ({
        ...prev,
        stations: stationOptions
      }));
    } catch (error) {
      logger.error('Error loading stations for line', error);
      toast.error(t("errors.loadStations"));
    }
  }, [city, t]);

  // Load lines and start from a blank form whenever the city changes
  useEffect(() => {
    if (isCityLoading || !city) return;
    setFormData({
      lineName: '',
      station: '',
      isCustomLine: false,
      isCustomStation: false,
    });
    form.reset();
    loadTransportData();
  }, [loadTransportData, isCityLoading, city, form]);

  const handleLineChange = (value: string) => {
    const isCustom = value === 'custom';
    setFormData(prev => ({
      ...prev,
      lineName: isCustom ? '' : value,
      station: '',
      isCustomLine: isCustom,
      isCustomStation: isCustom,
    }));
    form.setValue("line", isCustom ? '' : value);
    form.setValue("station", "");
    if (!isCustom) {
      loadStationsForLine(value);
    }
  };

  const handleStationChange = (value: string) => {
    const isCustom = value === 'custom';
    setFormData(prev => ({
      ...prev,
      station: isCustom ? '' : value,
      isCustomStation: isCustom,
    }));
    form.setValue("station", isCustom ? '' : value);
  };

  const handleCustomLineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      lineName: value,
    }));
    form.setValue("line", value);
  };

  const handleCustomStationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      station: value,
    }));
    form.setValue("station", value);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!city) return;
    try {
      setIsSubmitting(true);

      const result = await submitDisruption({
        city,
        line: values.line,
        station: values.station,
        comment: values.comment
      });

      if (result.success) {
        logger.info(`Disruption submitted successfully for city: ${city}, line: ${values.line}, station: ${values.station}`);
        toast.success(t("report.form.success"));
        form.reset();
        setFormData({
          lineName: "",
          station: "",
          isCustomLine: false,
          isCustomStation: false,
        });
        onDisruptionSubmitted?.();
      } else {
        logger.error(`Failed to submit disruption (HTTP ${result.status})`);
        toast.error(result.status === 429 ? t("report.form.error.tooMany") : t("report.form.error.submit"));
      }
    } catch (error) {
      logger.error('Error submitting form', error);
      toast.error(t("errors.unexpected"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const commentLength = form.watch("comment")?.length ?? 0;
  // Metro/RER have "stations", buses and trams have "stops"
  const selectedLineType = options.lines.find((l) => l.value === formData.lineName)?.type;
  const stopKind =
    selectedLineType === "metro" || selectedLineType === "rer"
      ? "station"
      : selectedLineType === "bus" || selectedLineType === "tramway"
        ? "stop"
        : "stationOrStop";
  const lineTypeLabel = (type: string) => {
    const key = type.toLowerCase();
    return ["bus", "metro", "rer", "tramway"].includes(key)
      ? t(`report.form.lineTypes.${key}`)
      : type;
  };

  return (
    <section id="report" className="w-full scroll-mt-20 space-y-4 md:sticky md:top-24" aria-labelledby="report-title">
      <div className="hidden h-10 items-center md:flex">
        <h2 id="report-title" className="text-lg font-bold tracking-tight truncate lg:text-xl">
          {t("report.title")}
        </h2>
      </div>
      <Card className="animate-fade-in-up">
        <CardContent className="p-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="line"
                render={() => (
                  <FormItem>
                    <FormLabel className="font-semibold">
                      {t("report.form.labels.line")}
                      <span className="text-destructive" aria-hidden> *</span>
                    </FormLabel>
                    <FormControl>
                      <div className={cn(
                        "transition-opacity",
                        (!city || isLoadingData) && "opacity-50 pointer-events-none"
                      )}>
                        {formData.isCustomLine ? (
                          <div className="flex gap-2 animate-fade-in">
                            <Input
                              value={formData.lineName}
                              onChange={handleCustomLineChange}
                              placeholder={t("report.form.placeholders.customLine")}
                              className="w-full"
                              autoFocus
                            />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  lineName: '',
                                  station: '',
                                  isCustomLine: false,
                                  isCustomStation: false,
                                }));
                                form.setValue("line", "");
                                form.setValue("station", "");
                              }}
                              className="shrink-0"
                            >
                              {t("common.back")}
                            </Button>
                          </div>
                        ) : (
                          <NativeSelect
                            value={formData.lineName}
                            onChange={e => handleLineChange(e.target.value)}
                            aria-label={t("report.form.labels.line")}
                            disabled={isLoadingData}
                          >
                            <option value="" disabled>
                              {isLoadingData ? t("common.loading") : t("report.form.placeholders.line")}
                            </option>
                            {Object.entries(options.groupedLines).map(([type, lines]) => (
                              <optgroup key={type} label={lineTypeLabel(type)}>
                                {lines.map((line) => (
                                  <option key={line.value} value={line.value}>
                                    {line.label}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                            <option value="custom">{t("report.form.otherLine")}</option>
                          </NativeSelect>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="station"
                render={() => (
                  <FormItem>
                    <FormLabel className="font-semibold">
                      {t(`report.form.labels.${stopKind}`)}
                      <span className="text-destructive" aria-hidden> *</span>
                    </FormLabel>
                    <FormControl>
                      <div className={cn(
                        "transition-opacity",
                        ((!formData.lineName && !formData.isCustomLine) || isLoadingData) && "opacity-50 pointer-events-none"
                      )}>
                        {formData.isCustomStation ? (
                          <Input
                            value={formData.station}
                            onChange={handleCustomStationChange}
                            placeholder={t(`report.form.placeholders.custom.${stopKind}`)}
                            className="w-full animate-fade-in"
                          />
                        ) : (
                          <NativeSelect
                            value={formData.station}
                            onChange={e => handleStationChange(e.target.value)}
                            aria-label={t(`report.form.labels.${stopKind}`)}
                            disabled={isLoadingData || !formData.lineName}
                          >
                            <option value="" disabled>
                              {isLoadingData ? t("common.loading") : t(`report.form.placeholders.${stopKind}`)}
                            </option>
                            {options.stations.map((station) => (
                              <option key={station.value} value={station.value}>
                                {station.label}
                              </option>
                            ))}
                            {formData.isCustomLine && <option value="custom">{t("report.form.otherStation")}</option>}
                          </NativeSelect>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="comment"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-baseline justify-between">
                      <FormLabel className="font-semibold">
                        {t("report.form.labels.comment")}
                        <span className="font-normal text-muted-foreground"> ({t("common.optional")})</span>
                      </FormLabel>
                      <span
                        className={cn(
                          "text-xs tabular-nums text-muted-foreground transition-colors",
                          commentLength >= 35 && "text-destructive"
                        )}
                        aria-live="polite"
                      >
                        {commentLength}/40
                      </span>
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder={t("report.form.placeholders.comment")}
                        className="resize-none"
                        rows={2}
                        {...field}
                        maxLength={40}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                variant="default"
                type="submit"
                className="w-full"
                disabled={isSubmitting || !city || isLoadingData}
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {isSubmitting ? t("common.sending") : t("report.form.submit")}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </section>
  );
}

export default SignalDisruptionForm;
