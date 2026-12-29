import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  Plus,
  Shield,
  Siren,
  TreePine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Contact {
  id: string;
  name: string;
  phone: string;
  type: "authority" | "emergency" | "custom";
  icon: typeof Phone;
}

const defaultContacts: Contact[] = [
  { id: "1", name: "Kenya Wildlife Service", phone: "+254 600 000 000", type: "authority", icon: TreePine },
  { id: "2", name: "Emergency Services", phone: "999", type: "emergency", icon: Siren },
  { id: "3", name: "Park Ranger HQ", phone: "+254 700 123 456", type: "authority", icon: Shield },
];

const smsTemplates = [
  "🚨 URGENT: Aggressive elephant spotted at my location. Please send help immediately.",
  "⚠️ Warning: Angry elephant detected nearby. Advise caution in the area.",
  "ℹ️ Elephant sighting report: Calm elephant observed. No immediate danger.",
];

export default function EmergencyPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState(defaultContacts);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const addContact = () => {
    if (!newName.trim() || !newPhone.trim()) return;
    setContacts([
      ...contacts,
      {
        id: Date.now().toString(),
        name: newName.trim(),
        phone: newPhone.trim(),
        type: "custom",
        icon: Phone,
      },
    ]);
    setNewName("");
    setNewPhone("");
    setDialogOpen(false);
  };

  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-lg font-bold">Emergency Contacts</h2>
      </div>

      {/* Quick dial */}
      <div className="grid grid-cols-2 gap-3">
        {contacts.slice(0, 2).map((c) => (
          <AlertDialog key={c.id}>
            <AlertDialogTrigger asChild>
              <button className="rounded-xl border-2 border-danger/30 bg-danger/5 p-4 text-center active:scale-[0.97] transition-transform">
                <c.icon className="h-7 w-7 text-danger mx-auto mb-2" />
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-xs text-muted-foreground font-mono mt-1">{c.phone}</p>
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Call {c.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  You are about to call {c.phone}. This will open your phone's dialer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction asChild>
                  <a href={`tel:${c.phone}`} className="bg-danger text-danger-foreground hover:bg-danger/90">
                    Call Now
                  </a>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ))}
      </div>

      {/* All contacts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">All Contacts</h3>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1">
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Emergency Contact</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs">Name</Label>
                  <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Contact name" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+254 ..." className="mt-1" />
                </div>
                <Button onClick={addContact} className="w-full" disabled={!newName.trim() || !newPhone.trim()}>
                  Add Contact
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-2">
          {contacts.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-center justify-between p-3">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center">
                    <c.icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{c.phone}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <a href={`tel:${c.phone}`}>
                      <Phone className="h-4 w-4 text-primary" />
                    </a>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <a href={`sms:${c.phone}`}>
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* SMS Templates */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Quick SMS Templates</h3>
        <div className="space-y-2">
          {smsTemplates.map((tpl, i) => (
            <Card key={i} className="cursor-pointer active:scale-[0.99] transition-transform">
              <CardContent className="p-3">
                <p className="text-xs leading-relaxed">{tpl}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
