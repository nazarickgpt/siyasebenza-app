import React, { useState } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import JobBoard from '../components/JobBoard';
import { CheckCircle2, Clock, DollarSign, RefreshCw, Phone, Mail, MapPin, FileText, Briefcase, GraduationCap, Wrench, ArrowRight } from 'lucide-react';

const Home = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    package: '',
    industry: '',
    experience: '',
    addons: '',
    details: ''
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.package || !formData.experience) {
      return;
    }
    const lines = [
      '*New CV Order from Website*',
      '',
      '*Name:* ' + formData.fullName,
      '*Phone:* ' + formData.phone,
      '*Email:* ' + formData.email,
      '*Package:* ' + formData.package,
      '*Industry:* ' + formData.industry,
      '*Experience:* ' + formData.experience
    ];
    if (formData.addons) lines.push('*Add-ons:* ' + formData.addons);
    if (formData.details) lines.push('*Details:* ' + formData.details);
    const message = encodeURIComponent(lines.join('\n'));
    window.open(`https://wa.me/27653670112?text=${message}`, '_blank');
    setFormData({ fullName: '', phone: '', email: '', package: '', industry: '', experience: '', addons: '', details: '' });
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/27653670112?text=Sawubona!%20I%20need%20help%20with%20my%20CV"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-8 right-8 z-50 w-16 h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-300 animate-pulse"
      >
        <Phone className="w-8 h-8" />
      </a>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#2C5F2D] to-[#1a4d1e] text-white py-20 px-6 overflow-hidden">
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1718220216044-006f43e3a9b1?w=1920')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        />
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6 drop-shadow-lg">
            Siyasebenza CV Services
          </h1>
          <p className="text-2xl md:text-3xl font-semibold text-[#FFB81C] mb-4">
            Thola Umsebenzi Ngokushesha | Get Hired Faster
          </p>
          <p className="text-lg md:text-xl mb-8 max-w-3xl mx-auto opacity-95">
            Professional CVs, LinkedIn Profiles & Job Applications for KwaMashu
            <br />
            From R30 • 2–3 Hours, Same Day Where Possible
          </p>
          <Button
            size="lg"
            onClick={() => scrollToSection('order')}
            className="bg-[#FFB81C] hover:bg-[#e5a519] text-[#1a1a1a] font-bold text-lg px-10 py-6 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
          >
            <FileText className="w-5 h-5 mr-2" />
            Order Your CV Now
          </Button>
          <button
            onClick={() => scrollToSection('jobs')}
            className="mt-3 sm:mt-0 sm:ml-3 inline-block border-2 border-white text-white hover:bg-white hover:text-[#2C5F2D] font-bold text-lg px-8 py-4 rounded-full transition-all duration-300"
          >
            Browse Jobs
          </button>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="bg-white py-12 px-6 shadow-md">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div className="flex flex-col items-center">
            <Clock className="w-12 h-12 text-[#2C5F2D] mb-3" />
            <div className="text-3xl font-extrabold text-[#2C5F2D] mb-1">2–3 Hours</div>
            <div className="text-gray-600 text-sm">Delivery Time</div>
          </div>
          <div className="flex flex-col items-center">
            <CheckCircle2 className="w-12 h-12 text-[#2C5F2D] mb-3" />
            <div className="text-3xl font-extrabold text-[#2C5F2D] mb-1">100%</div>
            <div className="text-gray-600 text-sm">ATS Optimized</div>
          </div>
          <div className="flex flex-col items-center">
            <DollarSign className="w-12 h-12 text-[#2C5F2D] mb-3" />
            <div className="text-3xl font-extrabold text-[#2C5F2D] mb-1">R30+</div>
            <div className="text-gray-600 text-sm">Starting Price</div>
          </div>
          <div className="flex flex-col items-center">
            <RefreshCw className="w-12 h-12 text-[#2C5F2D] mb-3" />
            <div className="text-3xl font-extrabold text-[#2C5F2D] mb-1">Unlimited</div>
            <div className="text-gray-600 text-sm">Revisions</div>
          </div>
        </div>
      </section>

      {/* Jobs Board Section */}
      <section id="jobs" className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#2C5F2D] mb-4">
              Jobs Board
            </h2>
            <p className="text-xl text-gray-600">
              Open vacancies in KwaMashu, Inanda, Ntuzuma and Durban — checked before they are posted
            </p>
          </div>
          <JobBoard />
        </div>
      </section>
      {/* Services/Pricing Section */}
      <section id="services" className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#2C5F2D] mb-4">
              Our Services
            </h2>
            <p className="text-xl text-gray-600">
              Professional CV services at prices that work for you
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Tier 1 */}
            <Card className="border-2 border-transparent hover:border-[#FFB81C] transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
              <CardHeader>
                <Badge variant="outline" className="w-fit mb-2 text-[#2C5F2D] border-[#2C5F2D]">
                  TIER 1
                </Badge>
                <CardTitle className="text-2xl">Emergency CV</CardTitle>
                <div className="text-4xl font-extrabold text-[#2C5F2D] my-4">R30</div>
                <CardDescription>One-time payment</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Basic professional CV (1-2 pages)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">ATS-friendly format</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">2–3 hour turnaround, same day where possible</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">PDF format</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Perfect for urgent applications</span>
                  </li>
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={() => scrollToSection('order')}
                  className="w-full bg-[#2C5F2D] hover:bg-[#1a4d1e] text-white"
                >
                  Order Now
                </Button>
              </CardFooter>
            </Card>

            {/* Tier 2 - Featured */}
            <Card className="border-4 border-[#FFB81C] relative bg-gradient-to-br from-[#fffbf0] to-white hover:-translate-y-2 transition-all duration-300 hover:shadow-2xl">
              <Badge className="absolute -top-3 right-4 bg-[#FFB81C] text-[#1a1a1a] hover:bg-[#FFB81C]">
                MOST POPULAR
              </Badge>
              <CardHeader>
                <Badge variant="outline" className="w-fit mb-2 text-[#2C5F2D] border-[#2C5F2D]">
                  TIER 2
                </Badge>
                <CardTitle className="text-2xl">Professional Package</CardTitle>
                <div className="text-4xl font-extrabold text-[#2C5F2D] my-4">R50</div>
                <CardDescription>One-time payment</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Professional CV (customized)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Basic cover letter template</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">2–3 hour turnaround, same day where possible</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">PDF + Word formats</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">1 revision included</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Best value for job seekers</span>
                  </li>
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={() => scrollToSection('order')}
                  className="w-full bg-[#2C5F2D] hover:bg-[#1a4d1e] text-white"
                >
                  Order Now
                </Button>
              </CardFooter>
            </Card>

            {/* Tier 3 */}
            <Card className="border-2 border-transparent hover:border-[#FFB81C] transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
              <CardHeader>
                <Badge variant="outline" className="w-fit mb-2 text-[#2C5F2D] border-[#2C5F2D]">
                  TIER 3
                </Badge>
                <CardTitle className="text-2xl">Complete Job Kit</CardTitle>
                <div className="text-4xl font-extrabold text-[#2C5F2D] my-4">R80</div>
                <CardDescription>One-time payment</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Professional CV</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Custom cover letter</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">LinkedIn profile optimization guide</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Indeed profile setup instructions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Interview prep tips document</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Unlimited revisions (48hrs)</span>
                  </li>
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={() => scrollToSection('order')}
                  className="w-full bg-[#2C5F2D] hover:bg-[#1a4d1e] text-white"
                >
                  Order Now
                </Button>
              </CardFooter>
            </Card>

            {/* Tier 4 */}
            <Card className="border-2 border-transparent hover:border-[#FFB81C] transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
              <CardHeader>
                <Badge variant="outline" className="w-fit mb-2 text-[#2C5F2D] border-[#2C5F2D]">
                  TIER 4
                </Badge>
                <CardTitle className="text-2xl">Career Transformation</CardTitle>
                <div className="text-4xl font-extrabold text-[#2C5F2D] my-4">R150</div>
                <CardDescription>One-time payment</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Executive CV (2-3 pages)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">LinkedIn profile written & uploaded</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Indeed profile created</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Cover letter</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">30-minute WhatsApp consultation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Job search strategy document</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2C5F2D] flex-shrink-0 mt-0.5" />
                    <span className="text-sm">7-day support period</span>
                  </li>
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={() => scrollToSection('order')}
                  className="w-full bg-[#2C5F2D] hover:bg-[#1a4d1e] text-white"
                >
                  Order Now
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      {/* Add-ons Section */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#2C5F2D] mb-4">
              Additional Services
            </h2>
            <p className="text-xl text-gray-600">Boost your job search success</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-l-4 border-l-[#FFB81C] hover:translate-x-1 transition-all duration-300 hover:shadow-lg bg-gray-50">
              <CardHeader>
                <FileText className="w-10 h-10 text-[#FFB81C] mb-3" />
                <CardTitle className="text-[#2C5F2D]">Job Application Assistant</CardTitle>
                <div className="text-2xl font-bold text-[#FFB81C] my-2">R20/application</div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  We apply on your behalf - Indeed, LinkedIn, PNet. Custom cover letter for each job. Confirmation screenshot sent.
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-[#FFB81C] hover:translate-x-1 transition-all duration-300 hover:shadow-lg bg-gray-50">
              <CardHeader>
                <Briefcase className="w-10 h-10 text-[#FFB81C] mb-3" />
                <CardTitle className="text-[#2C5F2D]">Interview Prep Pack</CardTitle>
                <div className="text-2xl font-bold text-[#FFB81C] my-2">R40</div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Industry-specific interview questions with sample answers in English + Zulu. Professional attire guide. Mock interview via WhatsApp.
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-[#FFB81C] hover:translate-x-1 transition-all duration-300 hover:shadow-lg bg-gray-50">
              <CardHeader>
                <Mail className="w-10 h-10 text-[#FFB81C] mb-3" />
                <CardTitle className="text-[#2C5F2D]">Monthly Job Alerts</CardTitle>
                <div className="text-2xl font-bold text-[#FFB81C] my-2">R50/month</div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Every Monday: 5-10 relevant job postings matched to your skills. Application deadline reminders. Direct links to apply.
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-[#FFB81C] hover:translate-x-1 transition-all duration-300 hover:shadow-lg bg-gray-50">
              <CardHeader>
                <FileText className="w-10 h-10 text-[#FFB81C] mb-3" />
                <CardTitle className="text-[#2C5F2D]">Reference Letter Writing</CardTitle>
                <div className="text-2xl font-bold text-[#FFB81C] my-2">R30</div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Professional reference letter drafted for your supervisor to sign. Increases your chances of getting hired.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Templates Section */}
      <section id="templates" className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#2C5F2D] mb-4">
              Our CV Templates
            </h2>
            <p className="text-xl text-gray-600">Professional designs that get you noticed</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="overflow-hidden hover:-translate-y-2 transition-all duration-300 hover:shadow-xl">
              <div 
                className="h-80 bg-gradient-to-br from-[#e8f5e9] to-[#f1f8e9] flex items-center justify-center relative overflow-hidden"
                style={{
                  backgroundImage: `url('https://images.pexels.com/photos/590044/pexels-photo-590044.jpeg?w=600')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <FileText className="w-20 h-20 text-white/90 relative z-10" />
              </div>
              <CardHeader>
                <CardTitle className="text-[#2C5F2D]">Professional Template</CardTitle>
                <CardDescription>
                  Perfect for banking, admin, corporate positions. Clean, ATS-optimized, professional layout.
                </CardDescription>
              
              <CardFooter className="flex flex-col gap-2">
                <a href="templates/Siyasebenza-CV-Template-Professional.docx" download className="w-full text-center bg-[#2C5F2D] hover:bg-[#234d24] text-white font-bold px-4 py-3 rounded-lg">
                  Download Word template (free)
                </a>
                <a href="templates/Siyasebenza-CV-Template-Professional.pdf" target="_blank" rel="noopener noreferrer" className="w-full text-center border-2 border-[#2C5F2D] text-[#2C5F2D] hover:bg-[#e8f5e9] font-semibold px-4 py-2 rounded-lg text-sm">
                  View PDF
                </a>
              </CardFooter>
</CardHeader>
            </Card>

            <Card className="overflow-hidden hover:-translate-y-2 transition-all duration-300 hover:shadow-xl">
              <div 
                className="h-80 bg-gradient-to-br from-[#e8f5e9] to-[#f1f8e9] flex items-center justify-center relative overflow-hidden"
                style={{
                  backgroundImage: `url('https://images.pexels.com/photos/3727513/pexels-photo-3727513.jpeg?w=600')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <GraduationCap className="w-20 h-20 text-white/90 relative z-10" />
              </div>
              <CardHeader>
                <CardTitle className="text-[#2C5F2D]">Graduate Template</CardTitle>
                <CardDescription>
                  Designed for fresh graduates and first-time job seekers. Highlights education and potential.
                </CardDescription>
              
              <CardFooter className="flex flex-col gap-2">
                <a href="templates/Siyasebenza-CV-Template-Graduate.docx" download className="w-full text-center bg-[#2C5F2D] hover:bg-[#234d24] text-white font-bold px-4 py-3 rounded-lg">
                  Download Word template (free)
                </a>
                <a href="templates/Siyasebenza-CV-Template-Graduate.pdf" target="_blank" rel="noopener noreferrer" className="w-full text-center border-2 border-[#2C5F2D] text-[#2C5F2D] hover:bg-[#e8f5e9] font-semibold px-4 py-2 rounded-lg text-sm">
                  View PDF
                </a>
              </CardFooter>
</CardHeader>
            </Card>

            <Card className="overflow-hidden hover:-translate-y-2 transition-all duration-300 hover:shadow-xl">
              <div 
                className="h-80 bg-gradient-to-br from-[#e8f5e9] to-[#f1f8e9] flex items-center justify-center relative overflow-hidden"
                style={{
                  backgroundImage: `url('https://images.pexels.com/photos/36453958/pexels-photo-36453958.jpeg?w=600')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <Wrench className="w-20 h-20 text-white/90 relative z-10" />
              </div>
              <CardHeader>
                <CardTitle className="text-[#2C5F2D]">Trades Template</CardTitle>
                <CardDescription>
                  Skills-focused for security, driving, technical, retail positions. Emphasizes certifications.
                </CardDescription>
              
              <CardFooter className="flex flex-col gap-2">
                <a href="templates/Siyasebenza-CV-Template-Trades.docx" download className="w-full text-center bg-[#2C5F2D] hover:bg-[#234d24] text-white font-bold px-4 py-3 rounded-lg">
                  Download Word template (free)
                </a>
                <a href="templates/Siyasebenza-CV-Template-Trades.pdf" target="_blank" rel="noopener noreferrer" className="w-full text-center border-2 border-[#2C5F2D] text-[#2C5F2D] hover:bg-[#e8f5e9] font-semibold px-4 py-2 rounded-lg text-sm">
                  View PDF
                </a>
              </CardFooter>
</CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#2C5F2D] mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600">Get your professional CV in 3 easy steps</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-20 h-20 bg-[#FFB81C] text-[#1a1a1a] rounded-full flex items-center justify-center text-4xl font-extrabold mx-auto mb-6 shadow-lg">
                1
              </div>
              <h3 className="text-2xl font-bold text-[#2C5F2D] mb-4">Fill the Form</h3>
              <p className="text-gray-600">
                Tell us about your experience, skills, and the job you're targeting. Takes 5 minutes.
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-[#FFB81C] text-[#1a1a1a] rounded-full flex items-center justify-center text-4xl font-extrabold mx-auto mb-6 shadow-lg">
                2
              </div>
              <h3 className="text-2xl font-bold text-[#2C5F2D] mb-4">We Create Your CV</h3>
              <p className="text-gray-600">
                Our experts craft your professional CV using ATS-optimized templates. Typically ready in 2–3 hours, same day where possible.
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-[#FFB81C] text-[#1a1a1a] rounded-full flex items-center justify-center text-4xl font-extrabold mx-auto mb-6 shadow-lg">
                3
              </div>
              <h3 className="text-2xl font-bold text-[#2C5F2D] mb-4">Review & Apply</h3>
              <p className="text-gray-600">
                We send you the draft via WhatsApp. Make revisions if needed, then start applying!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Order Form */}
      <section id="order" className="py-20 px-6 bg-gray-50">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#2C5F2D] mb-4">
              Order Your CV Now
            </h2>
            <p className="text-xl text-gray-600">Start your job search journey today</p>
          </div>

          <Card className="shadow-xl">
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Igama Lakho Eliphelele / Full Name *</Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    required
                    className="border-2 focus:border-[#2C5F2D]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">WhatsApp Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="0XXXXXXX"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    required
                    className="border-2 focus:border-[#2C5F2D]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                    className="border-2 focus:border-[#2C5F2D]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="package">Khetha Iphakeji / Select Package *</Label>
                  <Select onValueChange={(value) => handleInputChange('package', value)} required>
                    <SelectTrigger className="border-2 focus:border-[#2C5F2D]">
                      <SelectValue placeholder="Choose a package..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Emergency CV - R30">Emergency CV - R30</SelectItem>
                      <SelectItem value="Professional Package - R50">Professional Package - R50</SelectItem>
                      <SelectItem value="Complete Job Kit - R80">Complete Job Kit - R80</SelectItem>
                      <SelectItem value="Career Transformation - R150">Career Transformation - R150</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="industry">Industry/Field *</Label>
                  <Input
                    id="industry"
                    placeholder="e.g., Security, Retail, Admin, IT"
                    value={formData.industry}
                    onChange={(e) => handleInputChange('industry', e.target.value)}
                    required
                    className="border-2 focus:border-[#2C5F2D]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="experience">Years of Experience *</Label>
                  <Select onValueChange={(value) => handleInputChange('experience', value)} required>
                    <SelectTrigger className="border-2 focus:border-[#2C5F2D]">
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Entry Level / Matric Graduate">Entry Level / Matric Graduate</SelectItem>
                      <SelectItem value="1-3 years">1-3 years</SelectItem>
                      <SelectItem value="3-5 years">3-5 years</SelectItem>
                      <SelectItem value="5-10 years">5-10 years</SelectItem>
                      <SelectItem value="10+ years">10+ years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="addons">Additional Services (Optional)</Label>
                  <Select onValueChange={(value) => handleInputChange('addons', value)}>
                    <SelectTrigger className="border-2 focus:border-[#2C5F2D]">
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="None">None</SelectItem>
                      <SelectItem value="Job Application Assistant (+R20/app)">Job Application Assistant (+R20/app)</SelectItem>
                      <SelectItem value="Interview Prep Pack (+R40)">Interview Prep Pack (+R40)</SelectItem>
                      <SelectItem value="Monthly Job Alerts (+R50/month)">Monthly Job Alerts (+R50/month)</SelectItem>
                      <SelectItem value="Reference Letter (+R30)">Reference Letter (+R30)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="details">Tell Us About Yourself (Optional)</Label>
                  <Textarea
                    id="details"
                    placeholder="Any specific requirements or information we should know..."
                    value={formData.details}
                    onChange={(e) => handleInputChange('details', e.target.value)}
                    className="border-2 focus:border-[#2C5F2D] min-h-32"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-[#2C5F2D] hover:bg-[#1a4d1e] text-white font-bold text-lg py-6"
                >
                  <Phone className="w-5 h-5 mr-2" />
                  Send to WhatsApp
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] text-white py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12 mb-12">
            <div>
              <h3 className="text-2xl font-bold text-[#FFB81C] mb-4">
                Siyasebenza CV Services
              </h3>
              <p className="text-gray-300 leading-relaxed">
                Professional CV services for KwaMashu and surrounding areas. We help you get hired faster with ATS-optimized CVs and job search support.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-bold text-[#FFB81C] mb-4">Quick Links</h3>
              <div className="space-y-2">
                <button
                  onClick={() => scrollToSection('services')}
                  className="block text-gray-300 hover:text-[#FFB81C] transition-colors"
                >
                  Our Services
                </button>
                <button
                  onClick={() => scrollToSection('templates')}
                  className="block text-gray-300 hover:text-[#FFB81C] transition-colors"
                >
                  CV Templates
                </button>
                <button
                  onClick={() => scrollToSection('jobs')}
                  className="block text-gray-300 hover:text-[#FFB81C] transition-colors"
                >
                  Jobs Board
                </button>
                <button
                  onClick={() => scrollToSection('order')}
                  className="block text-gray-300 hover:text-[#FFB81C] transition-colors"
                >
                  Order Now
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-bold text-[#FFB81C] mb-4">Contact Us</h3>
              <div className="space-y-3 text-gray-300">
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#FFB81C]" />
                  <a href="https://wa.me/27653670112" target="_blank" rel="noopener noreferrer" className="hover:text-[#FFB81C]">WhatsApp: +27 65 367 0112</a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-[#FFB81C]" />
                  <a href="mailto:Siyasebenza.careers@gmail.com" className="hover:text-[#FFB81C]">Siyasebenza.careers@gmail.com</a>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-[#FFB81C]" />
                  <span>Serving KwaMashu, Inanda, Ntuzuma</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>© 2026 Siyasebenza CV Services. Helping KwaMashu thola umsebenzi.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
