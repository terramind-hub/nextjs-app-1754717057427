'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BMICalculator } from '@/components/BMICalculator';
import { storage, StoredProfile, StoredMeasurement, StoredSettings } from '@/lib/storage';
import { formatDate, formatNumber, calculateBMI, getBMICategory, generateId, isValidEmail, capitalize } from '@/lib/utils';
import { User, Settings, Scale, Ruler, Calendar, Target, Activity, Save, Edit, Camera, Mail, Phone, MapPin, Cake, Trophy, Zap, Timer, Flame } from 'lucide-react';

interface ProfileStats {
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  averageWorkoutDuration: number;
  currentStreak: number;
  longestStreak: number;
  favoriteExerciseType: string;
  totalGoalsCompleted: number;
  joinDate: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<StoredProfile | null>(null);
  const [measurements, setMeasurements] = useState<StoredMeasurement[]>([]);
  const [settings, setSettings] = useState<StoredSettings | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    location: '',
    bio: '',
    fitnessLevel: '',
    goals: '',
    preferredUnits: 'metric' as 'metric' | 'imperial'
  });

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = () => {
    const storedProfile = storage.getProfile();
    const storedMeasurements = storage.getMeasurements();
    const storedSettings = storage.getSettings();
    const workouts = storage.getWorkouts();
    const goals = storage.getGoals();

    setProfile(storedProfile);
    setMeasurements(storedMeasurements);
    setSettings(storedSettings);

    if (storedProfile) {
      setEditForm({
        name: storedProfile.name || '',
        email: storedProfile.email || '',
        phone: storedProfile.phone || '',
        dateOfBirth: storedProfile.dateOfBirth || '',
        location: storedProfile.location || '',
        bio: storedProfile.bio || '',
        fitnessLevel: storedProfile.fitnessLevel || '',
        goals: storedProfile.goals || '',
        preferredUnits: storedProfile.preferredUnits || 'metric'
      });
    }

    // Calculate profile stats
    const totalWorkouts = workouts.length;
    const totalDuration = workouts.reduce((sum, workout) => sum + workout.duration, 0);
    const totalCalories = workouts.reduce((sum, workout) => sum + workout.caloriesBurned, 0);
    const averageWorkoutDuration = totalWorkouts > 0 ? totalDuration / totalWorkouts : 0;

    // Calculate streaks
    const sortedWorkouts = workouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get unique workout dates
    const workoutDates = [...new Set(workouts.map(w => {
      const date = new Date(w.date);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    }))].sort((a, b) => b - a);

    // Calculate current streak
    for (let i = 0; i < workoutDates.length; i++) {
      const workoutDate = new Date(workoutDates[i]);
      const expectedDate = new Date(today.getTime() - (i * 24 * 60 * 60 * 1000));
      
      if (workoutDate.getTime() === expectedDate.getTime()) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Calculate longest streak
    const allDates = workoutDates.map(d => new Date(d));
    for (let i = 0; i < allDates.length; i++) {
      tempStreak = 1;
      for (let j = i + 1; j < allDates.length; j++) {
        const prevDate = allDates[j - 1];
        const currDate = allDates[j];
        const diff = (prevDate.getTime() - currDate.getTime()) / (24 * 60 * 60 * 1000);
        
        if (diff === 1) {
          tempStreak++;
        } else {
          break;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);
    }

    // Find favorite exercise type
    const exerciseTypeCount: { [key: string]: number } = {};
    workouts.forEach(workout => {
      workout.exercises.forEach(exercise => {
        exerciseTypeCount[exercise.type] = (exerciseTypeCount[exercise.type] || 0) + 1;
      });
    });
    const favoriteExerciseType = Object.keys(exerciseTypeCount).reduce((a, b) => 
      exerciseTypeCount[a] > exerciseTypeCount[b] ? a : b, 'strength'
    );

    const completedGoals = goals.filter(goal => goal.completed).length;
    const joinDate = storedProfile?.createdAt || new Date().toISOString();

    setStats({
      totalWorkouts,
      totalDuration,
      totalCalories,
      averageWorkoutDuration,
      currentStreak,
      longestStreak,
      favoriteExerciseType,
      totalGoalsCompleted: completedGoals,
      joinDate
    });
  };

  const handleSaveProfile = () => {
    if (!editForm.name.trim()) {
      alert('Name is required');
      return;
    }

    if (editForm.email && !isValidEmail(editForm.email)) {
      alert('Please enter a valid email address');
      return;
    }

    const profileData: Partial<StoredProfile> = {
      name: editForm.name.trim(),
      email: editForm.email.trim(),
      phone: editForm.phone.trim(),
      dateOfBirth: editForm.dateOfBirth,
      location: editForm.location.trim(),
      bio: editForm.bio.trim(),
      fitnessLevel: editForm.fitnessLevel,
      goals: editForm.goals.trim(),
      preferredUnits: editForm.preferredUnits
    };

    storage.saveProfile(profileData);
    
    // Update settings with preferred units
    const currentSettings = storage.getSettings();
    storage.saveSettings({
      ...currentSettings,
      units: editForm.preferredUnits
    });

    setIsEditing(false);
    loadProfileData();
  };

  const handleCancelEdit = () => {
    if (profile) {
      setEditForm({
        name: profile.name || '',
        email: profile.email || '',
        phone: profile.phone || '',
        dateOfBirth: profile.dateOfBirth || '',
        location: profile.location || '',
        bio: profile.bio || '',
        fitnessLevel: profile.fitnessLevel || '',
        goals: profile.goals || '',
        preferredUnits: profile.preferredUnits || 'metric'
      });
    }
    setIsEditing(false);
  };

  const getAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  const getLatestMeasurement = () => {
    if (measurements.length === 0) return null;
    return measurements.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  };

  const getFitnessLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'intermediate': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'advanced': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'expert': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getExerciseTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'strength': return <Zap className="h-4 w-4" />;
      case 'cardio': return <Activity className="h-4 w-4" />;
      case 'flexibility': return <Timer className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const latestMeasurement = getLatestMeasurement();
  const age = profile?.dateOfBirth ? getAge(profile.dateOfBirth) : null;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Profile</h1>
          <p className="text-muted-foreground">Manage your personal information and fitness preferences</p>
        </div>
        <Button
          onClick={() => isEditing ? handleSaveProfile() : setIsEditing(true)}
          className="flex items-center gap-2"
        >
          {isEditing ? (
            <>
              <Save className="h-4 w-4" />
              Save Changes
            </>
          ) : (
            <>
              <Edit className="h-4 w-4" />
              Edit Profile
            </>
          )}
        </Button>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
          <TabsTrigger value="measurements">Measurements</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Profile Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Your basic profile information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Enter your full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        placeholder="Enter your email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        placeholder="Enter your phone number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={editForm.dateOfBirth}
                        onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        placeholder="Enter your location"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {profile?.name && (
                      <div className="flex items-center gap-3">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{profile.name}</span>
                      </div>
                    )}
                    {profile?.email && (
                      <div className="flex items-center gap-3">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{profile.email}</span>
                      </div>
                    )}
                    {profile?.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{profile.phone}</span>
                      </div>
                    )}
                    {profile?.dateOfBirth && (
                      <div className="flex items-center gap-3">
                        <Cake className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(profile.dateOfBirth)} {age && `(${age} years old)`}</span>
                      </div>
                    )}
                    {profile?.location && (
                      <div className="flex items-center gap-3">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span>{profile.location}</span>
                      </div>
                    )}
                    {profile?.createdAt && (
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>Member since {formatDate(profile.createdAt)}</span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Fitness Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Fitness Profile
                </CardTitle>
                <CardDescription>
                  Your fitness level and goals
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="fitnessLevel">Fitness Level</Label>
                      <Select
                        value={editForm.fitnessLevel}
                        onValueChange={(value) => setEditForm({ ...editForm, fitnessLevel: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your fitness level" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="advanced">Advanced</SelectItem>
                          <SelectItem value="expert">Expert</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="goals">Fitness Goals</Label>
                      <Textarea
                        id="goals"
                        value={editForm.goals}
                        onChange={(e) => setEditForm({ ...editForm, goals: e.target.value })}
                        placeholder="Describe your fitness goals..."
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        placeholder="Tell us about yourself..."
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="preferredUnits">Preferred Units</Label>
                      <Select
                        value={editForm.preferredUnits}
                        onValueChange={(value: 'metric' | 'imperial') => setEditForm({ ...editForm, preferredUnits: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="metric">Metric (kg, cm)</SelectItem>
                          <SelectItem value="imperial">Imperial (lbs, ft/in)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {profile?.fitnessLevel && (
                      <div className="flex items-center gap-3">
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        <Badge className={getFitnessLevelColor(profile.fitnessLevel)}>
                          {capitalize(profile.fitnessLevel)}
                        </Badge>
                      </div>
                    )}
                    {profile?.goals && (
                      <div>
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <Target className="h-4 w-4 text-muted-foreground" />
                          Goals
                        </h4>
                        <p className="text-sm text-muted-foreground">{profile.goals}</p>
                      </div>
                    )}
                    {profile?.bio && (
                      <div>
                        <h4 className="font-medium mb-2">About</h4>
                        <p className="text-sm text-muted-foreground">{profile.bio}</p>
                      </div>
                    )}
                    {profile?.preferredUnits && (
                      <div className="flex items-center gap-3">
                        <Settings className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          Preferred units: {profile.preferredUnits === 'metric' ? 'Metric (kg, cm)' : 'Imperial (lbs, ft/in)'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {isEditing && (
                  <div className="flex gap-2 pt-4">
                    <Button onClick={handleSaveProfile} className="flex-1">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                    <Button variant="outline" onClick={handleCancelEdit} className="flex-1">
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="stats" className="space-y-6">
          {stats && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatNumber(stats.totalWorkouts)}</div>
                  <p className="text-xs text-muted-foreground">
                    Since {formatDate(stats.joinDate)}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
                  <Timer className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {Math.floor(stats.totalDuration / 60)}h {stats.totalDuration % 60}m
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg: {Math.floor(stats.averageWorkoutDuration / 60)}h {Math.round(stats.averageWorkoutDuration % 60)}m
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Calories Burned</CardTitle>
                  <Flame className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatNumber(stats.totalCalories)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total calories burned
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.currentStreak}</div>
                  <p className="text-xs text-muted-foreground">
                    Best: {stats.longestStreak} days
                  </p>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Achievements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Goals Completed</span>
                    <Badge variant="secondary">{stats.totalGoalsCompleted}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Favorite Exercise Type</span>
                    <Badge className="flex items-center gap-1">
                      {getExerciseTypeIcon(stats.favoriteExerciseType)}
                      {capitalize(stats.favoriteExerciseType)}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Longest Streak</span>
                    <Badge variant="outline">{stats.longestStreak} days</Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="h-5 w-5" />
                    Latest Measurements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {latestMeasurement ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Weight</span>
                        <span className="font-medium">
                          {latestMeasurement.weight} {profile?.preferredUnits === 'imperial' ? 'lbs' : 'kg'}
                        </span>
                      </div>
                      {latestMeasurement.height && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Height</span>
                          <span className="font-medium">
                            {latestMeasurement.height} {profile?.preferredUnits === 'imperial' ? 'in' : 'cm'}
                          </span>
                        </div>
                      )}
                      {latestMeasurement.weight && latestMeasurement.height && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm">BMI</span>
                          <Badge className={
                            getBMICategory(calculateBMI(latestMeasurement.weight, latestMeasurement.height, profile?.preferredUnits || 'metric')).toLowerCase().includes('normal') 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                          }>
                            {calculateBMI(latestMeasurement.weight, latestMeasurement.height, profile?.preferredUnits || 'metric').toFixed(1)}
                          </Badge>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Recorded on {formatDate(latestMeasurement.date)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No measurements recorded yet</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="measurements" className="space-y-6">
          <BMICalculator />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                App Settings
              </CardTitle>
              <CardDescription>
                Customize your app preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <p className="text-sm text-muted-foreground">
                  Theme settings are managed in the navigation bar
                </p>
              </div>
              
              <div className="space-y-2">
                <Label>Units</Label>
                <Select
                  value={profile?.preferredUnits || 'metric'}
                  onValueChange={(value: 'metric' | 'imperial') => {
                    if (profile) {
                      storage.saveProfile({ ...profile, preferredUnits: value });
                      loadProfileData();
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="metric">Metric (kg, cm)</SelectItem>
                    <SelectItem value="imperial">Imperial (lbs, ft/in)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Data Management</Label>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const data = {
                        profile: storage.getProfile(),
                        workouts: storage.getWorkouts(),
                        goals: storage.getGoals(),
                        measurements: storage.getMeasurements(),
                        settings: storage.getSettings()
                      };
                      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `fitness-tracker-backup-${formatDate(new Date())}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="w-full"
                  >
                    Export Data
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Download a backup of all your fitness data
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}