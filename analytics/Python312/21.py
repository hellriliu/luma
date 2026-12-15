def f(x,p):
    if x<=15 or p>4:return p==2 #or p==4
    if x%2==0:
        return f(x-3,p+1)and f(x-7,p+1) and f(x//4,p+1)
    else:
        return f(x-3,p+1)or f(x-7,p+1) or f(x//4,p+1)
print([x for x in range(16,90)if f(x,0)])
