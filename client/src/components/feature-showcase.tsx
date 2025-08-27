export default function FeatureShowcase() {
  const features = [
    {
      image: "https://images.unsplash.com/photo-1555949963-aa79dcee981c?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      title: "AI-Powered Coding",
      description: "Get intelligent code suggestions and completions",
    },
    {
      image: "https://images.unsplash.com/photo-1518432031352-d6fc5c10da5a?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      title: "Real-time Editing",
      description: "Collaborate and edit code in real-time",
    },
    {
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      title: "Multiple Models",
      description: "Access GPT-4, Claude, and other leading AI models",
    },
    {
      image: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
      title: "Lightning Fast",
      description: "Optimized for speed and performance",
    },
  ];

  return (
    <section className="bg-card border-t border-border p-8 hidden lg:block">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div key={index} className="text-center hover-lift cursor-pointer" data-testid={`feature-card-${index}`}>
              <img 
                src={feature.image} 
                alt={feature.title}
                className="rounded-lg w-full h-32 object-cover mb-4" 
              />
              <h3 className="font-semibold text-sm mb-2">{feature.title}</h3>
              <p className="text-xs text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
