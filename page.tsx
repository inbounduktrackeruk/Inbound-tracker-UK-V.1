"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Clock, User, RotateCcw, Plus, UserPlus, UserMinus, Settings, X, Download, Mail } from "lucide-react"

interface TeamMember {
  id: number
  name: string
  email: string // Added email field for notifications
  handraiserCount: number
  generalEnquiryCount: number
  lastAssigned: string | null
  status: "available" | "pto"
}

interface Assignment {
  id: number
  memberName: string
  leadType: "handraiser" | "general"
  source: string
  details: string
  timestamp: string
  inboundDate: string
  status: "valid" | "invalid"
}

export default function InboundTracker() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [handraiserIndex, setHandraiserIndex] = useState(0)
  const [generalIndex, setGeneralIndex] = useState(0)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [newAssignment, setNewAssignment] = useState({ leadType: "", source: "", details: "" })
  const [assignToSpecific, setAssignToSpecific] = useState<string>("")
  const [lastUpdated, setLastUpdated] = useState(new Date().toLocaleString())
  const [showTeamManagement, setShowTeamManagement] = useState(false)
  const [newMemberName, setNewMemberName] = useState("")
  const [newMemberEmail, setNewMemberEmail] = useState("") // Added email input state
  const [emailNotifications, setEmailNotifications] = useState(true) // Added email notification toggle
  const [emailConfig, setEmailConfig] = useState({
    serviceId: "",
    templateId: "",
    publicKey: "",
    fromEmail: "",
    fromName: "",
  })
  const [showEmailConfig, setShowEmailConfig] = useState(false)

  const availableMembers = teamMembers.filter((member) => member.status === "available")

  const getNextMemberForType = (leadType: "handraiser" | "general") => {
    if (teamMembers.length === 0) return null

    const currentIndex = leadType === "handraiser" ? handraiserIndex : generalIndex

    // Always start from the current rotation index and move forward only
    // Skip PTO members but never go backward in the rotation
    for (let i = 0; i < teamMembers.length; i++) {
      const checkIndex = (currentIndex + i) % teamMembers.length
      const member = teamMembers[checkIndex]

      if (member && member.status === "available") {
        return { member, nextIndex: checkIndex }
      }
    }

    return null
  }

  const nextHandraiserResult = getNextMemberForType("handraiser")
  const nextGeneralResult = getNextMemberForType("general")
  const nextHandraiserMember = nextHandraiserResult?.member || null
  const nextGeneralMember = nextGeneralResult?.member || null

  useEffect(() => {
    const script = document.createElement("script")
    script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"
    script.async = true
    script.onload = () => {
      console.log("[v0] EmailJS script loaded successfully")
      if (typeof window !== "undefined" && (window as any).emailjs && emailConfig.publicKey) {
        ;(window as any).emailjs.init(emailConfig.publicKey)
        console.log("[v0] EmailJS initialized with public key")
      }
    }
    script.onerror = () => {
      console.error("[v0] Failed to load EmailJS script")
    }
    document.head.appendChild(script)

    // Load saved email config from localStorage
    const savedConfig = localStorage.getItem("emailConfig")
    if (savedConfig) {
      setEmailConfig(JSON.parse(savedConfig))
    }

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script)
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined" && (window as any).emailjs && emailConfig.publicKey) {
      ;(window as any).emailjs.init(emailConfig.publicKey)
    }
  }, [emailConfig.publicKey])

  const saveEmailConfig = (config: typeof emailConfig) => {
    setEmailConfig(config)
    localStorage.setItem("emailConfig", JSON.stringify(config))
  }

  const sendEmailNotification = async (member: TeamMember, assignment: Assignment) => {
    console.log("[v0] Attempting to send email notification...")
    console.log("[v0] Email notifications enabled:", emailNotifications)
    console.log("[v0] Member email:", member.email)
    console.log("[v0] Email config:", {
      hasServiceId: !!emailConfig.serviceId,
      hasTemplateId: !!emailConfig.templateId,
      hasPublicKey: !!emailConfig.publicKey,
    })

    if (!emailNotifications) {
      console.log("[v0] Email notifications are disabled")
      return
    }

    if (!member.email) {
      console.log("[v0] Team member has no email address")
      return
    }

    if (!emailConfig.serviceId || !emailConfig.templateId || !emailConfig.publicKey) {
      console.log("[v0] EmailJS configuration incomplete")
      return
    }

    try {
      if (typeof window !== "undefined" && (window as any).emailjs) {
        const emailjs = (window as any).emailjs

        const templateParams = {
          email: member.email, // Primary field for {{email}} in EmailJS template
          to_name: member.name,
          member_name: member.name,
          lead_type: assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry",
          lead_source: assignment.source,
          lead_details: assignment.details || "No additional details provided",
          assigned_date: assignment.inboundDate,
          assignment_time: new Date(assignment.inboundDate).toLocaleTimeString(),
          from_name: emailConfig.fromName || "Lead Assignment System",
          company_name: emailConfig.fromName || "Your Company",
          message: `Date: ${assignment.inboundDate}
Team Member: ${member.name}
Lead Type: ${assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry"}
Lead Source: ${assignment.source}
Details: ${assignment.details || "No additional details provided"}`,
          formatted_date: new Date(assignment.inboundDate).toLocaleDateString(),
          formatted_time: new Date(assignment.inboundDate).toLocaleTimeString(),
        }

        console.log("[v0] EmailJS Sample Payload:")
        console.log("[v0] Service ID:", emailConfig.serviceId)
        console.log("[v0] Template ID:", emailConfig.templateId)
        console.log("[v0] Public Key:", emailConfig.publicKey)
        console.log("[v0] Template Parameters:", templateParams)

        const result = await emailjs.send(
          emailConfig.serviceId,
          emailConfig.templateId,
          templateParams,
          emailConfig.publicKey,
        )

        console.log("[v0] Email notification sent successfully:", result)
      } else {
        console.log("[v0] EmailJS not loaded or not available")
        throw new Error("EmailJS not available")
      }

      // Fallback browser notification
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(`New Lead Assigned to ${member.name}`, {
          body: `${assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry"} lead from ${assignment.source}`,
          icon: "/favicon.ico",
        })
      }
    } catch (error) {
      console.error("[v0] Failed to send email notification:", error)
      // Still show browser notification as fallback
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(`New Lead Assigned to ${member.name}`, {
          body: `${assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry"} lead from ${assignment.source}`,
          icon: "/favicon.ico",
        })
      }
    }
  }

  const assignLead = async () => {
    if (!newAssignment.leadType || !newAssignment.source.trim()) return

    let targetMember: TeamMember | undefined
    let nextRotationIndex: number

    if (assignToSpecific) {
      targetMember = teamMembers.find((m) => m.name === assignToSpecific)
      if (!targetMember) return

      // For manual assignments, don't advance the rotation
      nextRotationIndex = newAssignment.leadType === "handraiser" ? handraiserIndex : generalIndex
    } else {
      // Use the persistent rotation system
      const result = newAssignment.leadType === "handraiser" ? nextHandraiserResult : nextGeneralResult
      if (!result) return

      targetMember = result.member
      // Advance to the next position in the rotation (always forward)
      nextRotationIndex = (result.nextIndex + 1) % teamMembers.length
    }

    const assignment: Assignment = {
      id: Date.now(),
      memberName: targetMember.name,
      leadType: newAssignment.leadType as "handraiser" | "general",
      source: newAssignment.source,
      details: newAssignment.details,
      timestamp: new Date().toLocaleString(),
      inboundDate: new Date().toLocaleString(),
      status: "valid",
    }

    setAssignments((prev) => [assignment, ...prev])

    setTeamMembers((prev) =>
      prev.map((member) =>
        member.id === targetMember.id
          ? {
              ...member,
              handraiserCount:
                newAssignment.leadType === "handraiser" ? member.handraiserCount + 1 : member.handraiserCount,
              generalEnquiryCount:
                newAssignment.leadType === "general" ? member.generalEnquiryCount + 1 : member.generalEnquiryCount,
              lastAssigned: "Just now",
            }
          : member,
      ),
    )

    await sendEmailNotification(targetMember, assignment)

    if (!assignToSpecific) {
      if (newAssignment.leadType === "handraiser") {
        setHandraiserIndex(nextRotationIndex)
      } else {
        setGeneralIndex(nextRotationIndex)
      }
    }

    setNewAssignment({ leadType: "", source: "", details: "" })
    setAssignToSpecific("")
    setLastUpdated(new Date().toLocaleString())
  }

  const resetCounts = () => {
    setTeamMembers((prev) =>
      prev.map((member) => ({ ...member, handraiserCount: 0, generalEnquiryCount: 0, lastAssigned: null })),
    )
    setHandraiserIndex(0)
    setGeneralIndex(0)
    setAssignments([])
    setLastUpdated(new Date().toLocaleString())
  }

  const addTeamMember = () => {
    if (!newMemberName.trim()) return

    const newMember: TeamMember = {
      id: Date.now(),
      name: newMemberName.trim(),
      email: newMemberEmail.trim(), // Added email to new member
      handraiserCount: 0,
      generalEnquiryCount: 0,
      lastAssigned: null,
      status: "available",
    }

    setTeamMembers((prev) => [...prev, newMember])
    setNewMemberName("")
    setNewMemberEmail("") // Reset email input
    setLastUpdated(new Date().toLocaleString())
  }

  const removeTeamMember = (id: number) => {
    if (teamMembers.length <= 1) return

    setTeamMembers((prev) => prev.filter((member) => member.id !== id))
    setHandraiserIndex(0)
    setGeneralIndex(0)
    setLastUpdated(new Date().toLocaleString())
  }

  const toggleMemberStatus = (id: number) => {
    setTeamMembers((prev) =>
      prev.map((member) =>
        member.id === id ? { ...member, status: member.status === "available" ? "pto" : "available" } : member,
      ),
    )
    setLastUpdated(new Date().toLocaleString())
    // Note: Rotation indices are NOT modified here - they remain persistent
  }

  const markAsInvalid = (assignmentId: number) => {
    const assignment = assignments.find((a) => a.id === assignmentId)
    if (!assignment || assignment.status === "invalid") return

    setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? { ...a, status: "invalid" } : a)))

    const affectedMember = teamMembers.find((m) => m.name === assignment.memberName)
    if (affectedMember) {
      const memberIndex = teamMembers.findIndex((m) => m.id === affectedMember.id)

      // Set the rotation index so this member is next for the specific lead type
      if (assignment.leadType === "handraiser") {
        setHandraiserIndex(memberIndex)
      } else {
        setGeneralIndex(memberIndex)
      }
    }

    setTeamMembers((prev) =>
      prev.map((member) =>
        member.name === assignment.memberName
          ? {
              ...member,
              handraiserCount:
                assignment.leadType === "handraiser" ? Math.max(0, member.handraiserCount - 1) : member.handraiserCount,
              generalEnquiryCount:
                assignment.leadType === "general"
                  ? Math.max(0, member.generalEnquiryCount - 1)
                  : member.generalEnquiryCount,
            }
          : member,
      ),
    )

    setLastUpdated(new Date().toLocaleString())
  }

  const exportToExcel = () => {
    if (assignments.length === 0) return

    const csvContent = [
      ["Date", "Team Member", "Lead Type", "Source", "Details", "Status", "Assigned At"].join(","),
      ...assignments.map((assignment) =>
        [
          new Date(assignment.inboundDate).toLocaleDateString(),
          assignment.memberName,
          assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry",
          `"${assignment.source}"`,
          `"${assignment.details || ""}"`,
          assignment.status === "invalid" ? "Invalid" : "Valid",
          assignment.timestamp,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `inbound-leads-history-${new Date().toISOString().split("T")[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const requestNotificationPermission = () => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }
  }

  const getTodaysAssignments = () => {
    const today = new Date().toDateString()
    return assignments.filter((assignment) => {
      const assignmentDate = new Date(assignment.inboundDate).toDateString()
      return assignmentDate === today && assignment.status === "valid"
    })
  }

  const todaysAssignments = getTodaysAssignments()

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-4">
            <h1 className="text-3xl font-bold text-foreground">Inbound Lead Tracker</h1>
            <Button variant="outline" size="sm" onClick={() => setShowTeamManagement(!showTeamManagement)}>
              <Settings className="h-4 w-4 mr-2" />
              Manage Team
            </Button>
          </div>
          <p className="text-muted-foreground">
            Round-robin distribution • {availableMembers.length} available of {teamMembers.length} team members
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>Last updated: {lastUpdated}</span>
          </div>
        </div>

        {(showTeamManagement || teamMembers.length === 0) && (
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Team Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded bg-white">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <span className="font-medium">Email Notifications</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={emailNotifications ? "default" : "outline"}
                    size="sm"
                    onClick={() => setEmailNotifications(!emailNotifications)}
                  >
                    {emailNotifications ? "Enabled" : "Disabled"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setShowEmailConfig(!showEmailConfig)}>
                    Configure Email
                  </Button>
                  {emailNotifications && "Notification" in window && Notification.permission === "default" && (
                    <Button variant="outline" size="sm" onClick={requestNotificationPermission}>
                      Enable Browser Notifications
                    </Button>
                  )}
                </div>
              </div>

              {showEmailConfig && (
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader>
                    <CardTitle className="text-sm">Email Configuration (EmailJS)</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Set up EmailJS to send notifications from your own email address.{" "}
                      <a
                        href="https://www.emailjs.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        Get your EmailJS credentials here
                      </a>
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">Service ID</Label>
                        <Input
                          placeholder="service_xxxxxxx"
                          value={emailConfig.serviceId}
                          onChange={(e) => saveEmailConfig({ ...emailConfig, serviceId: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Template ID</Label>
                        <Input
                          placeholder="template_xxxxxxx"
                          value={emailConfig.templateId}
                          onChange={(e) => saveEmailConfig({ ...emailConfig, templateId: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Public Key</Label>
                      <Input
                        placeholder="Your EmailJS public key"
                        value={emailConfig.publicKey}
                        onChange={(e) => saveEmailConfig({ ...emailConfig, publicKey: e.target.value })}
                        className="text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">From Email</Label>
                        <Input
                          placeholder="your@email.com"
                          type="email"
                          value={emailConfig.fromEmail}
                          onChange={(e) => saveEmailConfig({ ...emailConfig, fromEmail: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">From Name</Label>
                        <Input
                          placeholder="Your Company"
                          value={emailConfig.fromName}
                          onChange={(e) => saveEmailConfig({ ...emailConfig, fromName: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground p-2 bg-white rounded border">
                      <strong>EmailJS Integration Guide:</strong>
                      <br />
                      <strong>1. Setup EmailJS Account:</strong>
                      <br />• Create account at{" "}
                      <a
                        href="https://www.emailjs.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        emailjs.com
                      </a>
                      <br />• Add an email service (Gmail, Outlook, etc.)
                      <br />
                      <br />
                      <strong>2. Create Email Template with these variables:</strong>
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{email}}"}</code> - Recipient email address
                      (REQUIRED)
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{to_name}}"}</code> - Team member name
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{lead_type}}"}</code> - Handraiser or
                      General Enquiry
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{lead_source}}"}</code> - Where the lead
                      came from
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{lead_details}}"}</code> - Additional lead
                      information
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{assigned_date}}"}</code> - When lead was
                      assigned
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{from_name}}"}</code> - Your company name
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{message}}"}</code> - Complete formatted
                      message with all lead details
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{formatted_date}}"}</code> - Date in
                      readable format
                      <br />• <code className="bg-gray-100 px-1 rounded">{"{{formatted_time}}"}</code> - Time in
                      readable format
                      <br />
                      <br />
                      <strong>3. Sample EmailJS Template:</strong>
                      <br />
                      <div className="bg-gray-50 p-2 rounded mt-1 text-xs font-mono">
                        Subject: New Lead Assigned - {"{{lead_type}}"} from {"{{lead_source}}"}
                        <br />
                        <br />
                        Hi {"{{to_name}}"},
                        <br />
                        <br />
                        You have been assigned a new lead with the following details:
                        <br />
                        <br />
                        {"{{message}}"}
                        <br />
                        <br />
                        Please follow up as soon as possible.
                        <br />
                        <br />
                        Best regards,
                        <br />
                        {"{{from_name}}"}
                      </div>
                      <br />
                      <strong>4. Sample Payload Structure:</strong>
                      <br />
                      <div className="bg-gray-50 p-2 rounded mt-1 text-xs font-mono">
                        emailjs.send(
                        <br />
                        &nbsp;&nbsp;"service_xxxxxxx", // Your Service ID
                        <br />
                        &nbsp;&nbsp;"template_xxxxxxx", // Your Template ID
                        <br />
                        &nbsp;&nbsp;{"{"}
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;email: "team.member@company.com",
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;to_name: "John Doe",
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;lead_type: "Handraiser",
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;lead_source: "Website Form",
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;lead_details: "Interested in pricing",
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;assigned_date: "2024-01-15 10:30 AM",
                        <br />
                        &nbsp;&nbsp;&nbsp;&nbsp;message: "Date: 2024-01-15 10:30 AM\\nTeam Member: John Doe\\nLead Type:
                        Handraiser\\nLead Source: Website Form\\nDetails: Interested in pricing"
                        <br />
                        &nbsp;&nbsp;{"}"},
                        <br />
                        &nbsp;&nbsp;"your_public_key" // Your Public Key
                        <br />)
                      </div>
                      <br />
                      <strong>Current Status:</strong>{" "}
                      {emailConfig.serviceId && emailConfig.templateId && emailConfig.publicKey
                        ? "✅ Ready to send emails"
                        : "❌ Configuration incomplete"}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Add new member */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter team member name"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                  />
                  <Input
                    placeholder="Enter email address"
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                  />
                  <Button onClick={addTeamMember} disabled={!newMemberName.trim()}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Email is optional but required for notifications</p>
              </div>

              {/* Current team members with remove option */}
              {teamMembers.length > 0 && (
                <div className="space-y-2">
                  <Label>Current Team Members:</Label>
                  <div className="grid grid-cols-1 gap-2">
                    {teamMembers.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-2 border rounded">
                        <div className="flex-1">
                          <span className="font-medium">{member.name}</span>
                          {member.email && <span className="text-sm text-muted-foreground ml-2">({member.email})</span>}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTeamMember(member.id)}
                          disabled={teamMembers.length <= 1}
                          className="text-red-600 hover:text-red-700"
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {teamMembers.length > 0 ? (
          <>
            {/* Next Up Section */}
            <Card className="border-primary/20 bg-card">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl text-primary flex items-center justify-center gap-2">
                  <User className="h-6 w-6" />
                  Next Up
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {availableMembers.length > 0 ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div className="text-center p-4 border rounded-lg bg-blue-50">
                        <h3 className="font-semibold text-blue-700 mb-2">Handraiser</h3>
                        <p className="text-lg font-bold">{nextHandraiserMember?.name}</p>
                        <Badge variant="secondary" className="mt-2">
                          Current: {nextHandraiserMember?.handraiserCount || 0}
                        </Badge>
                      </div>
                      <div className="text-center p-4 border rounded-lg bg-green-50">
                        <h3 className="font-semibold text-green-700 mb-2">General Enquiry</h3>
                        <p className="text-lg font-bold">{nextGeneralMember?.name}</p>
                        <Badge variant="outline" className="mt-2">
                          Current: {nextGeneralMember?.generalEnquiryCount || 0}
                        </Badge>
                      </div>
                    </div>

                    <div className="max-w-md mx-auto space-y-3">
                      <div>
                        <Label htmlFor="leadType">Lead Type</Label>
                        <Select
                          value={newAssignment.leadType}
                          onValueChange={(value) => setNewAssignment((prev) => ({ ...prev, leadType: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select lead type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="handraiser">Handraiser</SelectItem>
                            <SelectItem value="general">General Enquiry</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="assignTo">Assign To</Label>
                        <Select value={assignToSpecific} onValueChange={setAssignToSpecific}>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                newAssignment.leadType === "handraiser"
                                  ? `Auto: ${nextHandraiserMember?.name || "Select lead type first"}`
                                  : newAssignment.leadType === "general"
                                    ? `Auto: ${nextGeneralMember?.name || "Select lead type first"}`
                                    : "Select lead type first"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">
                              Auto:{" "}
                              {newAssignment.leadType === "handraiser"
                                ? nextHandraiserMember?.name
                                : newAssignment.leadType === "general"
                                  ? nextGeneralMember?.name
                                  : "Select lead type first"}
                            </SelectItem>
                            {availableMembers.map((member) => (
                              <SelectItem key={member.id} value={member.name}>
                                {member.name} (H:{member.handraiserCount} G:{member.generalEnquiryCount})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="source">Lead Source</Label>
                        <Input
                          id="source"
                          placeholder="e.g., Website form, Phone call, Email"
                          value={newAssignment.source}
                          onChange={(e) => setNewAssignment((prev) => ({ ...prev, source: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="details">Details (optional)</Label>
                        <Textarea
                          id="details"
                          placeholder="Additional notes about the lead..."
                          value={newAssignment.details}
                          onChange={(e) => setNewAssignment((prev) => ({ ...prev, details: e.target.value }))}
                          rows={2}
                        />
                      </div>
                      <Button
                        onClick={assignLead}
                        className="w-full"
                        disabled={!newAssignment.leadType || !newAssignment.source.trim()}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Assign to{" "}
                        {assignToSpecific ||
                          (newAssignment.leadType === "handraiser"
                            ? nextHandraiserMember?.name
                            : newAssignment.leadType === "general"
                              ? nextGeneralMember?.name
                              : "...")}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">All team members are currently on PTO</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Update team member status below to resume assignments
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Team Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamMembers.map((member, index) => (
                <Card
                  key={member.id}
                  className={`${
                    member.id === nextHandraiserMember?.id || member.id === nextGeneralMember?.id
                      ? "ring-2 ring-primary bg-card"
                      : ""
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{member.name}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Button
                          variant={member.status === "available" ? "default" : "secondary"}
                          size="sm"
                          onClick={() => toggleMemberStatus(member.id)}
                          className="text-xs"
                        >
                          {member.status === "available" ? "Available" : "PTO"}
                        </Button>
                        {member.id === nextHandraiserMember?.id && (
                          <Badge className="bg-blue-500 text-white text-xs">Next H</Badge>
                        )}
                        {member.id === nextGeneralMember?.id && (
                          <Badge className="bg-green-500 text-white text-xs">Next G</Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Handraiser:</span>
                      <span className="font-semibold">{member.handraiserCount}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">General Enquiry:</span>
                      <span className="font-semibold">{member.generalEnquiryCount}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Last assigned:</span>
                      <span className="text-xs text-muted-foreground">{member.lastAssigned || "Never"}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Today's Leads Section */}
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="text-lg text-blue-700 flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Today's Leads ({new Date().toLocaleDateString()})
                </CardTitle>
                <p className="text-sm text-blue-600">
                  {todaysAssignments.length} leads assigned today • Resets automatically at midnight
                </p>
              </CardHeader>
              <CardContent>
                {todaysAssignments.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No leads assigned today yet</p>
                ) : (
                  <div className="space-y-2">
                    {todaysAssignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="flex items-center gap-4 p-2 border border-blue-200 rounded bg-white text-sm"
                      >
                        <span className="text-muted-foreground min-w-[80px]">
                          {new Date(assignment.inboundDate).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <span className="font-medium min-w-[120px]">{assignment.memberName}</span>
                        <Badge
                          variant={assignment.leadType === "handraiser" ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry"}
                        </Badge>
                        <span className="text-muted-foreground flex-1">{assignment.source}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* History */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>History</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={exportToExcel} disabled={assignments.length === 0}>
                    <Download className="h-4 w-4 mr-2" />
                    Export to Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={resetCounts}>
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Reset All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {assignments.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No assignments yet</p>
                ) : (
                  <div className="space-y-2">
                    {assignments.slice(0, 10).map((assignment) => (
                      <div
                        key={assignment.id}
                        className={`flex items-center gap-4 p-2 border rounded hover:bg-muted/50 transition-colors text-sm ${
                          assignment.status === "invalid" ? "bg-red-50 border-red-200" : ""
                        }`}
                      >
                        <span className="text-muted-foreground min-w-[100px]">
                          {new Date(assignment.inboundDate).toLocaleDateString()}
                        </span>
                        <span className="font-medium min-w-[120px]">{assignment.memberName}</span>
                        <Badge
                          variant={assignment.leadType === "handraiser" ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry"}
                        </Badge>
                        <span className="text-muted-foreground flex-1">{assignment.source}</span>
                        {assignment.status === "invalid" ? (
                          <Badge variant="destructive" className="text-xs">
                            Invalid
                          </Badge>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsInvalid(assignment.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            title="Mark as invalid lead"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {assignments.some((a) => a.status === "invalid") && (
              <Card className="border-red-200 bg-red-50">
                <CardHeader>
                  <CardTitle className="text-lg text-red-700">Invalid Leads</CardTitle>
                  <p className="text-sm text-red-600">
                    These leads were marked as invalid and don't count toward team member totals
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {assignments
                      .filter((a) => a.status === "invalid")
                      .slice(0, 5)
                      .map((assignment) => (
                        <div
                          key={assignment.id}
                          className="flex items-center gap-4 p-2 border border-red-200 rounded bg-white text-sm"
                        >
                          <span className="text-muted-foreground min-w-[100px]">
                            {new Date(assignment.inboundDate).toLocaleDateString()}
                          </span>
                          <span className="font-medium min-w-[120px]">{assignment.memberName}</span>
                          <Badge
                            variant={assignment.leadType === "handraiser" ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {assignment.leadType === "handraiser" ? "Handraiser" : "General Enquiry"}
                          </Badge>
                          <span className="text-muted-foreground flex-1">{assignment.source}</span>
                          <Badge variant="destructive" className="text-xs">
                            Invalid
                          </Badge>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <h2 className="text-2xl font-semibold mb-4">Welcome to your Inbound Lead Tracker!</h2>
              <p className="text-muted-foreground mb-6">
                Get started by adding your team members above. Once you have your team set up, you can begin tracking
                and distributing leads fairly using our round-robin system.
              </p>
              <div className="flex justify-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <span>Add team members</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" />
                  <span>Fair distribution</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>Track history</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>Round-robin inbound tracker • Team of {teamMembers.length} • Fair distribution system</p>
        </div>
      </div>
    </div>
  )
}
