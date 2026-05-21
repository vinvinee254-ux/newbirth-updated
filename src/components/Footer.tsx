import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import logo from "@/assets/newbirth-logo.jpg";

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground mt-24">
      <div className="container py-14 grid gap-10 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <img src={logo} alt="Newbirth Institute" className="h-12 w-12 rounded-full ring-2 ring-accent object-cover" />
            <div>
              <div className="font-display font-bold text-lg">Newbirth Institute</div>
              <div className="text-xs text-accent italic">Where Quality Meets Excellence</div>
            </div>
          </div>
          <p className="text-sm text-primary-foreground/75">
            Empowering students with practical, industry-ready skills across hospitality, technology, business, engineering and more.
          </p>
        </div>

        <div>
          <h4 className="font-display text-base mb-4 text-accent">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-accent transition-smooth">About Us</Link></li>
            <li><Link to="/courses" className="hover:text-accent transition-smooth">Courses</Link></li>
            <li><Link to="/apply" className="hover:text-accent transition-smooth">Apply Now</Link></li>
            <li><Link to="/contact" className="hover:text-accent transition-smooth">Contact</Link></li>
            <li><Link to="/auth" className="hover:text-accent transition-smooth">Student Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base mb-4 text-accent">Contact</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2"><Phone className="h-4 w-4 mt-0.5 text-accent" /> <a href="tel:0727156404">0727 156 404</a></li>
            <li className="flex items-start gap-2"><Phone className="h-4 w-4 mt-0.5 text-accent" /> <a href="https://wa.me/254738092727">+254 738 092 727 (WhatsApp)</a></li>
            <li className="flex items-start gap-2"><Mail className="h-4 w-4 mt-0.5 text-accent" /> <a href="mailto:newbirthinstitute@gmail.com" className="break-all">newbirthinstitute@gmail.com</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base mb-4 text-accent">Visit Us</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 text-accent" /> Nyahururu, Nyeri Road, near Gwa Kung'u</li>
            <li className="flex items-start gap-2"><Clock className="h-4 w-4 mt-0.5 text-accent" /> Open 24/7</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="container py-5 text-xs text-center text-primary-foreground/60">
          © {new Date().getFullYear()} Newbirth Institute. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
