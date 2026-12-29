import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Filter, MapPin, ChevronRight, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmotionBadge, type EmotionState } from "@/components/EmotionBadge";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalyses, type Analysis } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function HistoryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [emotionFilter, setEmotionFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");

  const { data: analyses = [], isLoading } = useQuery({
    queryKey: ["analyses"],
    queryFn: fetchAnalyses,
  });

  const filtered = useMemo(() => {
    let list = [...analyses];

    if (search) {
      const q = search.toLowerCase();
      list = list.filter((r) => (r.address || "").toLowerCase().includes(q));
    }

    if (emotionFilter !== "all") {
      list = list.filter((r) => r.emotion === emotionFilter);
    }

    if (sortBy === "oldest") list.reverse();

    return list;
  }, [analyses, search, emotionFilter, sortBy]);

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, Analysis[]>();
    filtered.forEach((r) => {
      const date = r.created_at.slice(0, 10);
      const list = map.get(date) || [];
      list.push(r);
      map.set(date, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const formatDate = (d: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (d === today) return "Today";
    if (d === yesterday) return "Yesterday";
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner text="Loading history..." />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Analysis History</h2>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by location..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      <div className="flex gap-2">
        <Select value={emotionFilter} onValueChange={setEmotionFilter}>
          <SelectTrigger className="flex-1 h-9 text-xs">
            <Filter className="h-3.5 w-3.5 mr-1.5" />
            <SelectValue placeholder="Emotion" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Emotions</SelectItem>
            <SelectItem value="calm">Calm</SelectItem>
            <SelectItem value="angry">Angry</SelectItem>
            <SelectItem value="aggressive">Aggressive</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="flex-1 h-9 text-xs">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest First</SelectItem>
            <SelectItem value="oldest">Oldest First</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {grouped.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <span className="text-4xl block mb-2">🔍</span>
          <p className="text-sm">{analyses.length === 0 ? "No analyses yet. Start by analyzing an elephant!" : "No analyses found"}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([date, records]) => (
            <div key={date}>
              <p className="text-xs font-semibold text-muted-foreground mb-2">{formatDate(date)}</p>
              <div className="space-y-2">
                {records.map((item) => (
                  <Card key={item.id} className="cursor-pointer active:scale-[0.99] transition-transform" onClick={() => navigate(`/results/${item.id}`)}>
                    <CardContent className="flex items-center gap-3 p-3">
                      <div className="h-11 w-11 rounded-lg bg-muted overflow-hidden shrink-0">
                        {item.image_url ? (
                          <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex items-center justify-center h-full text-xl">🐘</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <EmotionBadge emotion={item.emotion as EmotionState} size="sm" />
                          <span className="text-xs text-muted-foreground">{item.confidence}%</span>
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{item.address || "Unknown"}</span>
                          <span>·</span>
                          <span className="shrink-0">{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
