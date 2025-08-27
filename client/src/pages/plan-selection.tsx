import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Star, Zap, Crown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PlanSelection() {
  const [, setLocation] = useLocation();
  const [selectedPlan, setSelectedPlan] = useState<'free' | 'premium' | null>(null);

  const handlePlanSelect = (plan: 'free' | 'premium') => {
    setSelectedPlan(plan);
    // Store plan in localStorage for the chat to access
    localStorage.setItem('selectedPlan', plan);
    setTimeout(() => {
      setLocation('/chat');
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-3 w-16 h-16 mx-auto mb-6 shadow-xl">
            <span className="text-2xl font-bold text-white">AC</span>
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">Choose Your AI Assistant Plan</h1>
          <p className="text-xl text-gray-300">Unlock the power of advanced AI coding assistance</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Free Plan */}
          <Card className={cn(
            "relative cursor-pointer transition-all duration-300 hover:scale-105 border-2",
            selectedPlan === 'free' ? "border-blue-500 shadow-xl shadow-blue-500/20" : "border-gray-600 hover:border-gray-500"
          )} onClick={() => handlePlanSelect('free')}>
            <CardHeader className="text-center pb-4">
              <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl text-white">Free Plan</CardTitle>
              <CardDescription className="text-gray-400">Perfect for getting started</CardDescription>
              <div className="text-3xl font-bold text-white mt-4">$0<span className="text-lg text-gray-400">/month</span></div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-gray-300">Basic AI responses</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-gray-300">5 messages per day</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-gray-300">Standard response speed</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-gray-300">Code syntax highlighting</span>
                </div>
              </div>
              <Button 
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700"
                data-testid="button-select-free"
              >
                Start Free
              </Button>
            </CardContent>
          </Card>

          {/* Premium Plan */}
          <Card className={cn(
            "relative cursor-pointer transition-all duration-300 hover:scale-105 border-2 bg-gradient-to-br from-purple-900/50 to-pink-900/50",
            selectedPlan === 'premium' ? "border-purple-500 shadow-xl shadow-purple-500/20" : "border-purple-600 hover:border-purple-500"
          )} onClick={() => handlePlanSelect('premium')}>
            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-sm font-semibold flex items-center space-x-1">
                <Crown className="w-4 h-4" />
                <span>MOST POPULAR</span>
              </div>
            </div>
            <CardHeader className="text-center pb-4 pt-8">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl text-white">Premium Plan</CardTitle>
              <CardDescription className="text-gray-300">For serious developers</CardDescription>
              <div className="text-3xl font-bold text-white mt-4">$19<span className="text-lg text-gray-400">/month</span></div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">Advanced AI with GPT-4 & Claude</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">Unlimited messages</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">Priority processing (3x faster)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">Advanced code analysis</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">Real-time collaboration</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">Custom AI personas</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="text-gray-200">24/7 priority support</span>
                </div>
              </div>
              <Button 
                className="w-full mt-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                data-testid="button-select-premium"
              >
                Upgrade to Premium
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-8">
          <p className="text-gray-400 text-sm">
            All plans include basic features • Cancel anytime • No hidden fees
          </p>
        </div>
      </div>
    </div>
  );
}