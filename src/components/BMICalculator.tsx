'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { storage, StoredMeasurement } from '@/lib/storage';
import { calculateBMI, getBMICategory, formatNumber, formatDate, generateId, convertWeight, convertHeight } from '@/lib/utils';
import { Calculator, Scale, Ruler, TrendingUp, Target, Calendar, Activity } from 'lucide-react';

interface BMICalculatorProps {
  onMeasurementSaved?: () => void;
}

export default function BMICalculator({ onMeasurementSaved }: BMICalculatorProps) {
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [feet, setFeet] = useState('');
  const [inches, setInches] = useState('');
  const [bmi, setBmi] = useState<number | null>(null);
  const [category, setCategory] = useState<string>('');
  const [measurements, setMeasurements] = useState<StoredMeasurement[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    loadMeasurements();
  }, []);

  const loadMeasurements = () => {
    const storedMeasurements = storage.getMeasurements();
    setMeasurements(storedMeasurements.slice(0, 10)); // Show last 10 measurements
  };

  const calculateBMIValue = () => {
    let heightInCm: number;
    let weightInKg: number;

    // Convert height to cm
    if (heightUnit === 'cm') {
      heightInCm = parseFloat(height);
    } else {
      const feetValue = parseFloat(feet) || 0;
      const inchesValue = parseFloat(inches) || 0;
      heightInCm = convertHeight(feetValue * 12 + inchesValue, 'in', 'cm');
    }

    // Convert weight to kg
    if (weightUnit === 'kg') {
      weightInKg = parseFloat(weight);
    } else {
      weightInKg = convertWeight(parseFloat(weight), 'lbs', 'kg');
    }

    if (heightInCm > 0 && weightInKg > 0) {
      const bmiValue = calculateBMI(weightInKg, heightInCm);
      const bmiCategory = getBMICategory(bmiValue);
      
      setBmi(bmiValue);
      setCategory(bmiCategory);
      
      return { bmi: bmiValue, category: bmiCategory, height: heightInCm, weight: weightInKg };
    }
    
    return null;
  };

  const handleCalculate = () => {
    calculateBMIValue();
  };

  const handleSaveMeasurement = () => {
    const result = calculateBMIValue();
    if (result) {
      const measurement: Omit<StoredMeasurement, 'id'> = {
        date: new Date().toISOString(),
        weight: result.weight,
        height: result.height,
        bmi: result.bmi,
        bodyFat: undefined,
        muscleMass: undefined,
        notes: `BMI: ${formatNumber(result.bmi)} (${result.category})`
      };

      storage.addMeasurement(measurement);
      loadMeasurements();
      onMeasurementSaved?.();
      
      // Reset form
      setHeight('');
      setWeight('');
      setFeet('');
      setInches('');
      setBmi(null);
      setCategory('');
    }
  };

  const getBMICategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'underweight':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'normal weight':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'overweight':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'obese':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getBMIProgress = (bmiValue: number) => {
    // Map BMI to a 0-100 scale for progress bar
    // Underweight: 0-18.5 (0-25%)
    // Normal: 18.5-25 (25-50%)
    // Overweight: 25-30 (50-75%)
    // Obese: 30+ (75-100%)
    if (bmiValue < 18.5) {
      return (bmiValue / 18.5) * 25;
    } else if (bmiValue < 25) {
      return 25 + ((bmiValue - 18.5) / 6.5) * 25;
    } else if (bmiValue < 30) {
      return 50 + ((bmiValue - 25) / 5) * 25;
    } else {
      return Math.min(75 + ((bmiValue - 30) / 10) * 25, 100);
    }
  };

  const getLatestTrend = () => {
    if (measurements.length < 2) return null;
    
    const latest = measurements[0];
    const previous = measurements[1];
    const change = latest.bmi - previous.bmi;
    
    return {
      change: formatNumber(Math.abs(change)),
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
      color: change > 0 ? 'text-red-600' : change < 0 ? 'text-green-600' : 'text-gray-600'
    };
  };

  const trend = getLatestTrend();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            BMI Calculator
          </CardTitle>
          <CardDescription>
            Calculate your Body Mass Index and track your measurements over time
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Height Input */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Ruler className="h-4 w-4" />
              Height
            </Label>
            <div className="flex gap-2">
              <Select value={heightUnit} onValueChange={(value: 'cm' | 'ft') => setHeightUnit(value)}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cm">cm</SelectItem>
                  <SelectItem value="ft">ft</SelectItem>
                </SelectContent>
              </Select>
              {heightUnit === 'cm' ? (
                <Input
                  type="number"
                  placeholder="170"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="flex-1"
                />
              ) : (
                <div className="flex gap-2 flex-1">
                  <Input
                    type="number"
                    placeholder="5"
                    value={feet}
                    onChange={(e) => setFeet(e.target.value)}
                    className="flex-1"
                  />
                  <span className="flex items-center text-sm text-muted-foreground">ft</span>
                  <Input
                    type="number"
                    placeholder="8"
                    value={inches}
                    onChange={(e) => setInches(e.target.value)}
                    className="flex-1"
                  />
                  <span className="flex items-center text-sm text-muted-foreground">in</span>
                </div>
              )}
            </div>
          </div>

          {/* Weight Input */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Scale className="h-4 w-4" />
              Weight
            </Label>
            <div className="flex gap-2">
              <Select value={weightUnit} onValueChange={(value: 'kg' | 'lbs') => setWeightUnit(value)}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="lbs">lbs</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder={weightUnit === 'kg' ? '70' : '154'}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="flex-1"
              />
            </div>
          </div>

          {/* Calculate Button */}
          <Button onClick={handleCalculate} className="w-full">
            <Calculator className="h-4 w-4 mr-2" />
            Calculate BMI
          </Button>

          {/* BMI Result */}
          {bmi !== null && (
            <div className="space-y-4 p-4 bg-muted rounded-lg">
              <div className="text-center space-y-2">
                <div className="text-3xl font-bold">{formatNumber(bmi)}</div>
                <Badge className={getBMICategoryColor(category)}>
                  {category}
                </Badge>
                {trend && (
                  <div className={`text-sm ${trend.color} flex items-center justify-center gap-1`}>
                    <TrendingUp className={`h-3 w-3 ${trend.direction === 'down' ? 'rotate-180' : ''}`} />
                    {trend.direction === 'stable' ? 'No change' : `${trend.change} from last measurement`}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>BMI Range</span>
                  <span>{formatNumber(bmi)}</span>
                </div>
                <Progress value={getBMIProgress(bmi)} className="h-2" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Underweight</span>
                  <span>Normal</span>
                  <span>Overweight</span>
                  <span>Obese</span>
                </div>
              </div>

              <Button onClick={handleSaveMeasurement} className="w-full" variant="outline">
                <Target className="h-4 w-4 mr-2" />
                Save Measurement
              </Button>
            </div>
          )}

          {/* BMI Categories Reference */}
          <div className="space-y-2">
            <h4 className="font-medium">BMI Categories</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span>Underweight:</span>
                <span>&lt; 18.5</span>
              </div>
              <div className="flex justify-between">
                <span>Normal:</span>
                <span>18.5 - 24.9</span>
              </div>
              <div className="flex justify-between">
                <span>Overweight:</span>
                <span>25 - 29.9</span>
              </div>
              <div className="flex justify-between">
                <span>Obese:</span>
                <span>≥ 30</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Measurement History */}
      {measurements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Measurements
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHistory(!showHistory)}
              >
                {showHistory ? 'Hide' : 'Show'} History
              </Button>
            </CardTitle>
          </CardHeader>
          {showHistory && (
            <CardContent>
              <div className="space-y-3">
                {measurements.map((measurement) => (
                  <div
                    key={measurement.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {formatDate(new Date(measurement.date))}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatNumber(measurement.weight)} kg • {formatNumber(measurement.height)} cm
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="font-medium">
                        BMI: {formatNumber(measurement.bmi)}
                      </div>
                      <Badge
                        className={getBMICategoryColor(getBMICategory(measurement.bmi))}
                        variant="secondary"
                      >
                        {getBMICategory(measurement.bmi)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}